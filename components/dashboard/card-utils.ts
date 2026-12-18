import type { CardData } from "./types";

export const CARD_DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

export function getDomainLabel(rawUrl: string | null): string | null {
  if (!rawUrl) return null;
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

export function getCardSnippet(card: CardData): string | null {
  if (card.type === "NOTE") {
    return card.content || card.aiSummary;
  }
  return card.aiSummary || card.extractedText || card.link;
}

export function isCardDraft(
  card: Pick<CardData, "type" | "title" | "content">,
): boolean {
  return card.type === "NOTE" && (card.title === "Untitled" || !card.content);
}

export function getCardStatusFlags(card: CardData) {
  return {
    isDraft: isCardDraft(card),
    isPending: card.ingestStatus === "PENDING" || card.aiStatus === "PENDING",
    isFailed: card.ingestStatus === "FAILED" || card.aiStatus === "FAILED",
  };
}
