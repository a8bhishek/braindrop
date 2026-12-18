export type CardType = "NOTE" | "LINK" | "CANVAS";
export type IngestStatus = "NONE" | "PENDING" | "READY" | "FAILED";
export type AiStatus = "NONE" | "PENDING" | "READY" | "FAILED";

export type TagData = {
  id: string;
  name: string;
};

export type CardData = {
  id: string;
  type: CardType;
  title: string;
  content: string | null;
  link: string | null;
  extractedText: string | null;
  ingestStatus: IngestStatus;
  ingestError: string | null;
  aiSummary: string | null;
  aiStatus: AiStatus;
  aiError: string | null;
  tags: TagData[];
  shareToken: string | null;
  createdAt: Date;
};
