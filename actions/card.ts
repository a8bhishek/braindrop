"use server";

import crypto from "crypto";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export type CardActionState = {
  error?: string;
  success?: boolean;
} | null;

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

  const title = formData.get("title") as string;
  const content = formData.get("content") as string | null;
  const link = formData.get("link") as string | null;

  if (!title || title.trim() === "") {
    return { error: "Title is required" };
  }

  if (type === "LINK" && (!link || link?.trim() === "")) {
    return { error: "URL is required for Link cards." };
  }

  try {
    await prisma.card.create({
      data: {
        type,
        title,
        content: content ? content : null,
        link: link ? link : null,
        userId: user.id,
      },
    });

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

export async function updateCardAction(cardId: string, title: string) {
  const user = await getCurrentUser();

  if (!user) return { error: "Unauthorized" };
  if (!title || title.trim() === "") {
    return { error: "Title cannot be empty" };
  }

  try {
    await prisma.card.updateMany({
      where: {
        id: cardId,
        userId: user.id,
      },
      data: {
        title: title.trim(),
      },
    });

    revalidatePath("/dashboard");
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
