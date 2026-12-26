import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { retrieveRelevantChunks } from "@/lib/embeddings";
import { streamRagAnswer } from "@/lib/ai";

export const maxDuration = 60;

const askSchema = z.object({
  question: z
    .string()
    .trim()
    .min(3, "Ask at least 3 characters.")
    .max(500, "Question is too long (max 500 characters)."),
});

export type AskSource = {
  index: number;
  cardId: string;
  cardTitle: string;
  cardType: "NOTE" | "LINK" | "CANVAS";
};

function encodeLine(payload: unknown): Uint8Array {
  return new TextEncoder().encode(`${JSON.stringify(payload)}\n`);
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limit = checkRateLimit(`ask:${user.id}`, 12, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many questions. Try again in ${limit.retryAfterSec}s.` },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }

  const parsed = askSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid question." },
      { status: 400 },
    );
  }

  const { question } = parsed.data;

  let chunks;
  try {
    chunks = await retrieveRelevantChunks(user.id, question);
  } catch (error) {
    console.error("RAG retrieval failed:", error);
    return NextResponse.json(
      { error: "Could not search your notes right now. Please try again." },
      { status: 503 },
    );
  }

  // Zero-sources short-circuit: don't call Gemini if nothing matched!
  if (chunks.length === 0) {
    const emptyStream = new ReadableStream({
      start(controller) {
        controller.enqueue(encodeLine({ type: "sources", sources: [] }));
        controller.enqueue(
          encodeLine({
            type: "delta",
            text: "I couldn't find anything relevant in your saved cards for that question yet. Try saving a note or indexing your cards first.",
          }),
        );
        controller.close();
      },
    });

    return new Response(emptyStream, {
      headers: { "Content-Type": "application/x-ndjson; charset=utf-8" },
    });
  }

  // Group multiple chunks belonging to the same card under 1 citation number
  const grouped = new Map<string, { source: AskSource; snippets: string[] }>();

  for (const chunk of chunks) {
    let entry = grouped.get(chunk.cardId);
    if (!entry) {
      entry = {
        source: {
          index: grouped.size + 1,
          cardId: chunk.cardId,
          cardTitle: chunk.cardTitle,
          cardType: chunk.cardType,
        },
        snippets: [],
      };
      grouped.set(chunk.cardId, entry);
    }
    entry.snippets.push(chunk.content);
  }

  const sources = Array.from(grouped.values()).map((entry) => entry.source);
  const sourcesBlock = Array.from(grouped.values())
    .map(
      ({ source, snippets }) =>
        `[${source.index}] (${source.cardType}) Title: ${source.cardTitle}\n${snippets.join("\n---\n")}`,
    )
    .join("\n\n");

  const stream = new ReadableStream({
    async start(controller) {
      try {
        controller.enqueue(encodeLine({ type: "sources", sources }));

        for await (const text of streamRagAnswer({
          question,
          sourcesBlock,
          signal: req.signal,
        })) {
          controller.enqueue(encodeLine({ type: "delta", text }));
        }
      } catch (error) {
        if (!req.signal.aborted) {
          console.error("RAG streaming failed:", error);
          controller.enqueue(
            encodeLine({
              type: "error",
              error: "AI ran into an error while answering. Please try again.",
            }),
          );
        }
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
