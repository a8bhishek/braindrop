"use server";

import crypto from "crypto";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { getHostnameFallback, ingestLinkCard } from "@/lib/ingest";

export type CardActionState = {
  error?: string;
  success?: boolean;
} | null;

function isValidHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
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
        userId: user.id,
      },
      select: { id: true },
    });

    if (type === "LINK") {
      after(async () => {
        await ingestLinkCard(createdCard.id, { autoTitle: !trimmedTitle });
      });
    }

    revalidatePath("/dashboard");
    return { success: true };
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

    revalidatePath("/dashboard");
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
      },
    });

    if (!existingCard) {
      return { error: "Card not found" };
    }

    const updateData: {
      title: string;
      content?: string | null;
      link?: string | null;
    } = {
      title: trimmedTitle,
    };

    if (existingCard.type === "NOTE" && data.content !== undefined) {
      const trimmedContent = data.content?.trim() ?? "";
      updateData.content = trimmedContent ? trimmedContent : null;
    }

    if (existingCard.type === "LINK" && data.link !== undefined) {
      const trimmedLink = data.link?.trim() ?? "";
      if (!trimmedLink) {
        return { error: "URL cannot be empty for Link cards" };
      }
      if (!isValidHttpUrl(trimmedLink)) {
        return { error: "Please enter a valid http:// or https:// URL." };
      }
      updateData.link = trimmedLink;
    }

    await prisma.card.update({
      where: { id: existingCard.id },
      data: updateData,
    });

    revalidatePath("/dashboard");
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

    revalidatePath("/dashboard");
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

    revalidatePath("/dashboard");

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

    revalidatePath("/dashboard");
    return { success: true };
  } catch (error) {
    console.error("Error retrying card ingest:", error);
    return { error: "Failed to retry fetching link" };
  }
}
