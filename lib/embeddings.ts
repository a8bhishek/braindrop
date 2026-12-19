import crypto from "node:crypto";
import { GoogleGenAI } from "@google/genai";
import { prisma } from "./prisma";

const EMBEDDING_MODEL = "gemini-embedding-001";
const EMBEDDING_DIMENSIONS = 768;
const CHUNK_SIZE = 900;
const CHUNK_OVERLAP = 150;
const MAX_CHUNKS_PER_CARD = 20;
const EMBED_TIMEOUT_MS = 15_000;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }
  return new GoogleGenAI({ apiKey });
}

function l2Normalize(values: number[]): number[] {
  let sumSq = 0;
  for (const v of values) {
    sumSq += v * v;
  }
  const norm = Math.sqrt(sumSq);
  if (norm === 0) return values;
  return values.map((v) => v / norm);
}

export function toVectorLiteral(values: number[]): string {
  return `[${values.join(",")}]`;
}

export function chunkText(text: string): string[] {
  const cleaned = text.trim();
  if (!cleaned) return [];

  if (cleaned.length <= CHUNK_SIZE) {
    return [cleaned];
  }

  const chunks: string[] = [];
  let start = 0;

  while (start < cleaned.length && chunks.length < MAX_CHUNKS_PER_CARD) {
    let end = Math.min(start + CHUNK_SIZE, cleaned.length);

    if (end < cleaned.length) {
      const lastSpace = cleaned.lastIndexOf(" ", end);
      if (lastSpace > start + CHUNK_SIZE * 0.6) {
        end = lastSpace;
      }
    }

    const piece = cleaned.slice(start, end).trim();
    if (piece) {
      chunks.push(piece);
    }

    if (end >= cleaned.length) {
      break;
    }

    start = Math.max(start + 1, end - CHUNK_OVERLAP);
  }

  return chunks;
}

export async function embedQuery(query: string): Promise<number[]> {
  const ai = getAiClient();
  const response = await ai.models.embedContent({
    model: EMBEDDING_MODEL,
    contents: query.trim(),
    config: {
      taskType: "RETRIEVAL_QUERY",
      outputDimensionality: EMBEDDING_DIMENSIONS,
      abortSignal: AbortSignal.timeout(EMBED_TIMEOUT_MS),
    },
  });

  const values = response.embeddings?.[0]?.values;
  if (!values || values.length !== EMBEDDING_DIMENSIONS) {
    throw new Error("Gemini returned an invalid query embedding.");
  }

  return l2Normalize(values);
}

async function embedDocuments(
  chunks: string[],
  title: string,
): Promise<number[][]> {
  const ai = getAiClient();
  const response = await ai.models.embedContent({
    model: EMBEDDING_MODEL,
    contents: chunks,
    config: {
      taskType: "RETRIEVAL_DOCUMENT",
      title: title.slice(0, 200),
      outputDimensionality: EMBEDDING_DIMENSIONS,
      abortSignal: AbortSignal.timeout(EMBED_TIMEOUT_MS),
    },
  });

  const embeddings = response.embeddings;
  if (!embeddings || embeddings.length !== chunks.length) {
    throw new Error("Gemini returned mismatched embedding count.");
  }

  return embeddings.map((item) => {
    if (!item.values || item.values.length !== EMBEDDING_DIMENSIONS) {
      throw new Error("Gemini returned an invalid document embedding.");
    }
    return l2Normalize(item.values);
  });
}

export async function indexCardChunks(cardId: string): Promise<boolean> {
  const card = await prisma.card.findUnique({
    where: { id: cardId },
    select: {
      id: true,
      userId: true,
      type: true,
      title: true,
      content: true,
      extractedText: true,
      aiSummary: true,
      updatedAt: true,
    },
  });

  if (!card) return false;

  const bodyText = card.type === "LINK" ? card.extractedText : card.content;
  const combinedText = [card.title, card.aiSummary, bodyText]
    .filter((part): part is string => Boolean(part?.trim()))
    .join("\n\n")
    .trim();

  const chunks = chunkText(combinedText);

  if (chunks.length === 0) {
    await prisma.cardChunk.deleteMany({ where: { cardId: card.id } });
    return true;
  }

  try {
    const vectors = await embedDocuments(chunks, card.title);

    const saved = await prisma.$transaction(async (tx) => {
      const [locked] = await tx.$queryRaw<{ updatedAt: Date }[]>`
              SELECT "updatedAt" FROM "Card" WHERE "id" = ${card.id} FOR UPDATE
            `;

      if (!locked || locked.updatedAt.getTime() !== card.updatedAt.getTime()) {
        return false;
      }

      await tx.cardChunk.deleteMany({ where: { cardId: card.id } });

      for (let index = 0; index < chunks.length; index++) {
        await tx.$executeRaw`
          INSERT INTO "CardChunk" ("id", "cardId", "userId", "chunkIndex", "content", "embedding")
          VALUES (
            ${crypto.randomUUID()},
            ${card.id},
            ${card.userId},
            ${index},
            ${chunks[index]},
            ${toVectorLiteral(vectors[index])}::vector
          )
        `;
      }
      return true;
    });
    return saved;
  } catch (error) {
    console.error("Failed to index card chunks:", error);
    return false;
  }
}

const MIN_SIMILARITY = 0.45;

export async function semanticSearchCardIds(
  userId: string,
  query: string,
  limit = 20,
): Promise<{ cardId: string; similarity: number }[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  try {
    const queryVector = await embedQuery(trimmed);
    const vectorLiteral = toVectorLiteral(queryVector);

    const chunkCandidateLimit = Math.max(limit * 3, 60);

    const rows = await prisma.$queryRaw<
      { cardId: string; similarity: number }[]
    >`
     WITH top_chunks AS (
      SELECT
      cc."cardId",
      1 - (cc."embedding" <=> ${vectorLiteral}::vector) AS "similarity"
       FROM "CardChunk" cc
        WHERE cc."userId" = ${userId}
        AND cc."embedding" IS NOT NULL
        ORDER BY cc."embedding" <=> ${vectorLiteral}::vector ASC
        LIMIT ${chunkCandidateLimit}
     )

      SELECT
        "cardId",
        MAX("similarity")::float8 AS "similarity"
        FROM top_chunks
        GROUP BY "cardId"
        HAVING MAX("similarity") >= ${MIN_SIMILARITY}
        ORDER BY "similarity" DESC
        LIMIT ${limit}
    `;

    return rows;
  } catch (error) {
    console.error("Semantic search failed, falling back to keyword:", error);
    return [];
  }
}

export type RetrievedChunk = {
  chunkId: string;
  cardId: string;
  cardTitle: string;
  cardType: "NOTE" | "LINK" | "CANVAS";
  content: string;
  similarity: number;
};

export async function retrieveRelevantChunks(
  userId: string,
  query: string,
  limit = 6,
  maxPerCard = 2,
): Promise<RetrievedChunk[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const queryVector = await embedQuery(trimmed);
  const vectorLiteral = toVectorLiteral(queryVector);

  // 1. Fetch top 20 candidate chunks for THIS user only
  const rows = await prisma.$queryRaw<RetrievedChunk[]>`
    SELECT
      cc."id" AS "chunkId",
      cc."cardId" AS "cardId",
      c."title" AS "cardTitle",
      c."type"::text AS "cardType",
      cc."content" AS "content",
      (1 - (cc."embedding" <=> ${vectorLiteral}::vector))::float8 AS "similarity"
    FROM "CardChunk" cc
    INNER JOIN "Card" c ON c."id" = cc."cardId"
    WHERE cc."userId" = ${userId}
      AND cc."embedding" IS NOT NULL
      AND (1 - (cc."embedding" <=> ${vectorLiteral}::vector)) >= ${MIN_SIMILARITY}
    ORDER BY cc."embedding" <=> ${vectorLiteral}::vector ASC
    LIMIT 20
  `;

  // 2. Keep at most `maxPerCard` chunks per card, up to `limit` total
  const results: RetrievedChunk[] = [];
  const countsByCard = new Map<string, number>();

  for (const row of rows) {
    const count = countsByCard.get(row.cardId) ?? 0;
    if (count >= maxPerCard) {
      continue;
    }
    results.push(row);
    countsByCard.set(row.cardId, count + 1);

    if (results.length >= limit) {
      break;
    }
  }

  return results;
}
