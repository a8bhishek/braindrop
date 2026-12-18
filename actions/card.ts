"use server";

import crypto from "crypto";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { getHostnameFallback, ingestLinkCard } from "@/lib/ingest";
import { enrichCardWithAi, normalizeTag, normalizeTags } from "@/lib/ai";
import { indexCardChunks } from "@/lib/embeddings";
import { checkRateLimit } from "@/lib/rate-limit";

export type CardActionState = {
  error?: string;
  success?: boolean;
  cardId?: string;
} | null;

function isValidHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export async function createQuickNoteAction(): Promise<CardActionState> {
  const user = await getCurrentUser();

  if (!user) {
    return { error: "You must be logged in to create a card." };
  }

  try {
    const createdCard = await prisma.card.create({
      data: {
        type: "NOTE",
        title: "Untitled",
        content: null,
        link: null,
        ingestStatus: "NONE",
        aiStatus: "NONE",
        userId: user.id,
      },
      select: { id: true },
    });

    revalidatePath("/dashboard", "layout");
    return { success: true, cardId: createdCard.id };
  } catch (error) {
    console.error("Error creating note:", error);
    return { error: "Failed to create note. Please try again." };
  }
}

export async function addCardAction(
  _prevState: CardActionState,
  formData: FormData,
): Promise<CardActionState> {
  const user = await getCurrentUser();

  if (!user) {
    return { error: "You must be logged in to create a card." };
  }

  const type = formData.get("type");

  if (type !== "NOTE" && type !== "LINK" && type !== "CANVAS") {
    return { error: "Invalid card type." };
  }

  const rawTitle = (formData.get("title") as string | null) ?? "";
  const trimmedTitle = rawTitle.trim();
  const content = formData.get("content") as string | null;
  const link = formData.get("link") as string | null;
  const trimmedLink = link?.trim() ?? "";

  if (type !== "LINK" && !trimmedTitle) {
    return { error: "Title is required" };
  }

  if (type === "LINK") {
    if (!trimmedLink) {
      return { error: "URL is required for Link cards." };
    }
    if (!isValidHttpUrl(trimmedLink)) {
      return { error: "Please enter a valid http:// or https:// URL." };
    }
  }

  const rawTags = (formData.get("tags") as string | null) ?? "";
  const manualTags = normalizeTags(rawTags.split(","));
  const autoAi = type === "NOTE" && formData.get("autoAi") === "on";
  const shouldRunNoteAi =
    autoAi && `${trimmedTitle} ${content?.trim() ?? ""}`.trim().length >= 30;

  const initialTitle =
    trimmedTitle || (type === "LINK" ? getHostnameFallback(trimmedLink) : "");

  try {
    const createdCard = await prisma.card.create({
      data: {
        type,
        title: initialTitle,
        content: content?.trim() ? content.trim() : null,
        link: type === "LINK" ? trimmedLink : null,
        ingestStatus: type === "LINK" ? "PENDING" : "NONE",
        aiStatus: shouldRunNoteAi ? "PENDING" : "NONE",
        userId: user.id,
        ...(manualTags.length > 0
          ? {
              tags: {
                connectOrCreate: manualTags.map((name) => ({
                  where: { userId_name: { userId: user.id, name } },
                  create: { name, userId: user.id },
                })),
              },
            }
          : {}),
      },
      select: { id: true },
    });

    if (type === "LINK") {
      after(async () => {
        await ingestLinkCard(createdCard.id, { autoTitle: !trimmedTitle });
      });
    } else {
      after(async () => {
        if (shouldRunNoteAi) {
          await enrichCardWithAi(createdCard.id);
        }
        await indexCardChunks(createdCard.id);
      });
    }

    revalidatePath("/dashboard", "layout");
    return { success: true, cardId: createdCard.id };
  } catch (error) {
    console.error("Error creating card:", error);
    return { error: "Failed to create card. Please try again." };
  }
}

export async function deleteCardAction(cardId: string) {
  const user = await getCurrentUser();

  if (!user) return { error: "Unauthorized" };

  try {
    await prisma.card.deleteMany({
      where: {
        userId: user.id,
        id: cardId,
      },
    });

    await prisma.tag.deleteMany({
      where: {
        userId: user.id,
        cards: { none: {} },
      },
    });

    revalidatePath("/dashboard", "layout");
    return { success: true };
  } catch (error) {
    console.error("Error deleting card:", error);
    return { error: "Failed to delete card" };
  }
}

export async function updateCardAction(
  cardId: string,
  data: {
    title: string;
    content?: string | null;
    link?: string | null;
  },
  options?: {
    skipReindex?: boolean;
  },
): Promise<{ success?: boolean; error?: string }> {
  const user = await getCurrentUser();
  if (!user) return { error: "Unauthorized" };

  const trimmedTitle = data.title?.trim();
  if (!trimmedTitle) {
    return { error: "Title cannot be empty" };
  }

  try {
    const existingCard = await prisma.card.findFirst({
      where: {
        id: cardId,
        userId: user.id,
      },
      select: {
        id: true,
        type: true,
        shareToken: true,
        link: true,
      },
    });

    if (!existingCard) {
      return { error: "Card not found" };
    }

    const updateData: {
      title: string;
      content?: string | null;
      link?: string | null;
      ingestStatus?: "PENDING";
      ingestError?: null;
      extractedText?: null;
      aiSummary?: null;
      aiStatus?: "NONE";
      aiError?: null;
    } = {
      title: trimmedTitle,
    };

    if (existingCard.type === "NOTE" && data.content !== undefined) {
      const trimmedContent = data.content?.trim() ?? "";
      updateData.content = trimmedContent ? trimmedContent : null;
    }

    let linkChanged = false;

    if (existingCard.type === "LINK" && data.link !== undefined) {
      const trimmedLink = data.link?.trim() ?? "";
      if (!trimmedLink) {
        return { error: "URL cannot be empty for Link cards" };
      }
      if (!isValidHttpUrl(trimmedLink)) {
        return { error: "Please enter a valid http:// or https:// URL." };
      }
      linkChanged = trimmedLink !== existingCard.link;

      if (linkChanged) {
        updateData.link = trimmedLink;
        updateData.ingestStatus = "PENDING";
        updateData.ingestError = null;
        updateData.extractedText = null;
        updateData.aiSummary = null;
        updateData.aiStatus = "NONE";
        updateData.aiError = null;
      }
    }

    await prisma.card.update({
      where: { id: existingCard.id },
      data: updateData,
    });

    if (linkChanged) {
      await prisma.cardChunk.deleteMany({
        where: { cardId: existingCard.id },
      });
    }

    after(async () => {
      if (linkChanged) {
        await ingestLinkCard(existingCard.id);
      } else if (!options?.skipReindex) {
        await indexCardChunks(existingCard.id);
      }
    });

    revalidatePath("/dashboard", "layout");
    if (existingCard.shareToken) {
      revalidatePath(`/share/${existingCard.shareToken}`);
    }
    return { success: true };
  } catch (error) {
    console.error("Error updating card:", error);
    return { error: "Failed to update card" };
  }
}

export async function shareCardAction(
  cardId: string,
): Promise<{ shareToken?: string; error?: string }> {
  const user = await getCurrentUser();
  if (!user) return { error: "Unauthorized" };

  try {
    const existingCard = await prisma.card.findFirst({
      where: {
        id: cardId,
        userId: user.id,
      },
      select: {
        id: true,
        shareToken: true,
      },
    });

    if (!existingCard) {
      return { error: "Card not found" };
    }

    if (existingCard.shareToken) {
      return { shareToken: existingCard.shareToken };
    }

    const token = crypto.randomBytes(16).toString("hex");

    await prisma.card.update({
      where: { id: existingCard.id },
      data: { shareToken: token },
    });

    revalidatePath("/dashboard", "layout");
    return { shareToken: token };
  } catch (error) {
    console.error("Error sharing card:", error);
    return { error: "Failed to share card" };
  }
}

export async function unshareCardAction(
  cardId: string,
): Promise<{ success?: boolean; error?: string }> {
  const user = await getCurrentUser();
  if (!user) return { error: "Unauthorized" };

  try {
    const existingCard = await prisma.card.findFirst({
      where: {
        id: cardId,
        userId: user.id,
      },
      select: {
        id: true,
        shareToken: true,
      },
    });

    if (!existingCard) {
      return { error: "Card not found" };
    }

    await prisma.card.update({
      where: { id: existingCard.id },
      data: { shareToken: null },
    });

    revalidatePath("/dashboard", "layout");

    if (existingCard.shareToken) {
      revalidatePath(`/share/${existingCard.shareToken}`);
    }
    return { success: true };
  } catch (error) {
    console.error("Error unsharing card:", error);
    return { error: "Failed to stop sharing card" };
  }
}

export async function retryIngestAction(
  cardId: string,
): Promise<{ success?: boolean; error?: string }> {
  const user = await getCurrentUser();
  if (!user) return { error: "Unauthorized" };

  const rate = checkRateLimit(`ai:${user.id}`, 15, 60_000);
  if (!rate.allowed) {
    return { error: `Too many requests. Please wait ${rate.retryAfterSec}s.` };
  }

  try {
    const existingCard = await prisma.card.findFirst({
      where: {
        id: cardId,
        userId: user.id,
      },
      select: {
        id: true,
        type: true,
        link: true,
      },
    });

    if (!existingCard || existingCard.type !== "LINK" || !existingCard.link) {
      return { error: "Link card not found" };
    }

    await prisma.card.update({
      where: { id: existingCard.id },
      data: {
        ingestStatus: "PENDING",
        ingestError: null,
      },
    });

    after(async () => {
      await ingestLinkCard(existingCard.id);
    });

    revalidatePath("/dashboard", "layout");
    return { success: true };
  } catch (error) {
    console.error("Error retrying card ingest:", error);
    return { error: "Failed to retry fetching link" };
  }
}

export async function retryAiAction(
  cardId: string,
): Promise<{ success?: boolean; error?: string }> {
  const user = await getCurrentUser();
  if (!user) return { error: "Unauthorized" };

  const rate = checkRateLimit(`ai:${user.id}`, 15, 60_000);
  if (!rate.allowed) {
    return { error: `Too many requests. Please wait ${rate.retryAfterSec}s.` };
  }

  try {
    const existingCard = await prisma.card.findFirst({
      where: { id: cardId, userId: user.id },
      select: { id: true, type: true, ingestStatus: true },
    });

    if (!existingCard) {
      return { error: "Card not found" };
    }

    if (existingCard.type === "LINK" && existingCard.ingestStatus !== "READY") {
      return { error: "Fetch the link content before generating AI summary." };
    }

    await prisma.card.update({
      where: { id: existingCard.id },
      data: { aiStatus: "PENDING", aiError: null },
    });

    after(async () => {
      await enrichCardWithAi(existingCard.id);
      await indexCardChunks(existingCard.id);
    });

    revalidatePath("/dashboard", "layout");
    return { success: true };
  } catch (error) {
    console.error("Error retrying AI enrichment:", error);
    return { error: "Failed to run AI enrichment" };
  }
}

export async function addTagAction(
  cardId: string,
  rawName: string,
): Promise<{ success?: boolean; error?: string }> {
  const user = await getCurrentUser();
  if (!user) return { error: "Unauthorized" };

  const tagName = normalizeTag(rawName);
  if (!tagName) {
    return { error: "Tag must be 2–30 letters or numbers." };
  }

  try {
    const existingCard = await prisma.card.findFirst({
      where: { id: cardId, userId: user.id },
      select: { id: true },
    });

    if (!existingCard) {
      return { error: "Card not found" };
    }

    await prisma.card.update({
      where: { id: existingCard.id },
      data: {
        tags: {
          connectOrCreate: {
            where: { userId_name: { userId: user.id, name: tagName } },
            create: { name: tagName, userId: user.id },
          },
        },
      },
    });

    revalidatePath("/dashboard", "layout");
    return { success: true };
  } catch (error) {
    console.error("Error adding tag:", error);
    return { error: "Failed to add tag" };
  }
}

export async function removeTagAction(
  cardId: string,
  tagId: string,
): Promise<{ success?: boolean; error?: string }> {
  const user = await getCurrentUser();
  if (!user) return { error: "Unauthorized" };

  try {
    const existingCard = await prisma.card.findFirst({
      where: { id: cardId, userId: user.id },
      select: { id: true },
    });

    if (!existingCard) {
      return { error: "Card not found" };
    }

    await prisma.card.update({
      where: { id: existingCard.id },
      data: {
        tags: {
          disconnect: { id: tagId },
        },
      },
    });

    await prisma.tag.deleteMany({
      where: {
        id: tagId,
        userId: user.id,
        cards: { none: {} },
      },
    });

    revalidatePath("/dashboard", "layout");
    return { success: true };
  } catch (error) {
    console.error("Error removing tag:", error);
    return { error: "Failed to remove tag" };
  }
}

export async function reindexMissingCardsAction(): Promise<{
  indexed?: number;
  error?: string;
}> {
  const user = await getCurrentUser();
  if (!user) return { error: "Unauthorized" };

  const rate = checkRateLimit(`ai:${user.id}`, 15, 60_000);
  if (!rate.allowed) {
    return { error: `Too many requests. Please wait ${rate.retryAfterSec}s.` };
  }

  const BATCH_SIZE = 3;
  let indexed = 0;

  try {
    const unindexedCards = await prisma.card.findMany({
      where: {
        userId: user.id,
        chunks: { none: {} },
        OR: [{ type: "NOTE" }, { type: "LINK", ingestStatus: "READY" }],
      },
      select: { id: true },
      take: 25,
    });

    for (let i = 0; i < unindexedCards.length; i += BATCH_SIZE) {
      const batch = unindexedCards.slice(i, i + BATCH_SIZE);
      const results = await Promise.all(
        batch.map((card) => indexCardChunks(card.id)),
      );
      indexed += results.filter(Boolean).length;
    }

    if (unindexedCards.length > 0 && indexed === 0) {
      return { error: "Failed to index cards. Please try again later." };
    }

    revalidatePath("/dashboard", "layout");
    return { indexed };
  } catch (error) {
    console.error("Error reindexing cards:", error);
    return { error: "Failed to index cards" };
  }
}
