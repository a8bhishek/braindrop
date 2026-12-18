import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, Globe, Sparkles } from "lucide-react";
import { prisma } from "@/lib/prisma";
import BrandIcon from "@/components/BrandIcon";
import ThemeToggleButton from "@/components/ThemeToggleButton";
import MarkdownPreview from "@/components/dashboard/MarkdownPreview";

const SHARED_DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

const getSharedCard = cache(async (token: string) => {
  return prisma.card.findUnique({
    where: { shareToken: token },
    select: {
      type: true,
      title: true,
      content: true,
      link: true,
      extractedText: true,
      ingestStatus: true,
      aiSummary: true,
      aiStatus: true,
      createdAt: true,
      tags: {
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      },
      user: {
        select: { name: true },
      },
    },
  });
});

function getSafeHttpUrl(rawUrl: string | null): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function getHostname(rawUrl: string | null): string | null {
  if (!rawUrl) return null;
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

function getReadingMinutes(text: string | null): number | null {
  if (!text?.trim()) return null;
  const words = text.trim().split(/\s+/).length;
  return Math.max(1, Math.round(words / 220));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>;
}): Promise<Metadata> {
  const { token } = await params;
  const card = await getSharedCard(token);

  if (!card) {
    return { title: "Card Not Found — BrainDrop" };
  }

  return {
    title: `${card.title} — BrainDrop`,
    description:
      card.aiSummary ||
      (card.content
        ? card.content.slice(0, 150)
        : "Read-only card shared on BrainDrop."),
  };
}

export default async function SharedCardPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const card = await getSharedCard(token);

  if (!card) {
    notFound();
  }

  const safeLink = getSafeHttpUrl(card.link);
  const hostname = getHostname(safeLink);
  const readMinutes = getReadingMinutes(card.extractedText);
  const authorName = card.user.name ? card.user.name : "a BrainDrop user";

  return (
    <div className="min-h-screen bg-bd-editor text-bd-text flex flex-col">
      {/* Minimal public top bar */}
      <header className="h-14 border-b border-bd-border px-6 flex items-center justify-between bg-bd-editor/90 backdrop-blur-xs sticky top-0 z-20">
        <Link href="/" className="flex items-center gap-2">
          <BrandIcon className="w-5 h-5 text-bd-accent shrink-0" />
          <span className="font-semibold tracking-tight text-sm text-bd-text">
            BrainDrop
          </span>
        </Link>

        <div className="flex items-center gap-2.5">
          <ThemeToggleButton />
          <Link
            href="/signup"
            className="text-xs px-3 py-1.5 rounded-lg bg-bd-accent text-white font-medium hover:opacity-90 transition-opacity"
          >
            Get Started
          </Link>
        </div>
      </header>

      {/* Clean read-only Inkdrop-style article canvas */}
      <main className="flex-1 w-full max-w-[74ch] mx-auto px-6 md:px-8 py-10 md:py-14">
        <article>
          {/* Meta row */}
          <div className="flex flex-wrap items-center gap-2 text-xs text-bd-text-faint">
            <span className="text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded bg-bd-surface border border-bd-border text-bd-text-muted">
              {card.type}
            </span>
            <span>•</span>
            <span>Shared by {authorName}</span>
            <span>•</span>
            <time dateTime={card.createdAt.toISOString()}>
              {SHARED_DATE_FORMATTER.format(new Date(card.createdAt))}
            </time>
            {card.tags.length > 0 && (
              <>
                <span>•</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {card.tags.map((tag) => (
                    <span
                      key={tag.id}
                      className="text-[11px] px-2 py-0.5 rounded-full bg-bd-surface border border-bd-border text-bd-text-muted"
                    >
                      #{tag.name}
                    </span>
                  ))}
                </div>
              </>
            )}
          </div>

          <h1 className="text-3xl font-bold tracking-tight mt-4 text-bd-text wrap-break-word">
            {card.title}
          </h1>

          {/* AI Summary */}
          {card.aiStatus === "READY" && card.aiSummary && (
            <div className="mt-6 rounded-xl border border-bd-border bg-bd-surface/60 px-4 py-3.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-bd-text mb-1.5">
                <Sparkles className="w-3.5 h-3.5 text-violet-400" />
                <span>AI Summary</span>
              </div>
              <p className="text-xs text-bd-text-muted leading-relaxed">
                {card.aiSummary}
              </p>
            </div>
          )}

          <div className="mt-8 pt-6 border-t border-bd-border">
            {card.type === "NOTE" && (
              <MarkdownPreview
                content={card.content ?? ""}
                emptyFallback="This shared note has no content yet."
                className="bd-reader bd-reader-md"
              />
            )}

            {card.type === "LINK" && (
              <div className="space-y-6">
                {safeLink ? (
                  <a
                    href={safeLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-3 rounded-xl border border-bd-border bg-bd-surface/50 hover:bg-bd-surface-hover px-4 py-3 transition-colors group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Globe className="w-4 h-4 text-bd-accent shrink-0" />
                      <span className="text-sm text-bd-accent truncate">
                        {safeLink}
                      </span>
                    </div>
                    <ExternalLink className="w-4 h-4 text-bd-text-faint group-hover:text-bd-text shrink-0" />
                  </a>
                ) : (
                  <p className="text-sm text-bd-text-faint">
                    Invalid or unsupported link URL.
                  </p>
                )}

                {card.ingestStatus === "READY" && card.extractedText && (
                  <div>
                    <div className="flex items-center gap-2 text-[11px] text-bd-text-faint pb-3 mb-5 border-b border-bd-border">
                      <span className="font-semibold uppercase tracking-wider text-bd-text-muted">
                        Saved Reader Copy
                      </span>
                      {hostname && (
                        <>
                          <span>•</span>
                          <span>{hostname}</span>
                        </>
                      )}
                      {readMinutes && (
                        <>
                          <span>•</span>
                          <span>{readMinutes} min read</span>
                        </>
                      )}
                    </div>
                    <MarkdownPreview
                      content={card.extractedText}
                      className="bd-reader bd-reader-md"
                    />
                  </div>
                )}
              </div>
            )}

            {card.type === "CANVAS" && (
              <p className="text-sm text-bd-text-muted italic">
                This shared card format cannot be previewed.
              </p>
            )}
          </div>

          <footer className="mt-12 pt-5 border-t border-bd-border flex items-center justify-between text-xs text-bd-text-faint">
            <span>Read-only snapshot shared via BrainDrop</span>
            <Link
              href="/signup"
              className="text-bd-accent hover:underline font-medium"
            >
              Open your workspace →
            </Link>
          </footer>
        </article>
      </main>
    </div>
  );
}
