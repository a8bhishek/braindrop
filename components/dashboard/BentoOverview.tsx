"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowUpRight,
  FileText,
  Globe,
  Inbox,
  Link2,
  Share2,
  Sparkles,
  X,
} from "lucide-react";
import { CARD_DATE_FORMATTER, getDomainLabel } from "./card-utils";
import CardStatusDots from "./CardStatusDots";
import { DashboardSearchInput, SortDropdown } from "./DashboardSearchControls";
import MarkdownPreview from "./MarkdownPreview";
import { buildDashboardHref } from "./navigation";
import NewCardSplitButton from "./NewCardSplitButton";
import ReindexBanner from "./ReindexBanner";
import type { CardData } from "./types";
import AskBrainButton from "./AskBrainButton";

function getPreviewMarkdown(raw: string, maxChars = 900): string {
  const trimmed = raw.trim();
  if (trimmed.length <= maxChars) return trimmed;
  const sliced = trimmed.slice(0, maxChars);
  const fenceCount = (sliced.match(/```/g) ?? []).length;
  return fenceCount % 2 === 1 ? `${sliced}\n\`\`\`` : sliced;
}

const STATUS_LABELS: Record<string, string> = {
  inbox: "Inbox",
  drafts: "Drafts",
  shared: "Shared",
  failed: "Needs Attention",
};

type BentoOverviewProps = {
  cards: CardData[];
  unindexedCount: number;
  emptyTitle: string;
  emptySubtitle: string;
  activeStatus?: string;
  activeTag?: string;
  activeQuery?: string;
};

export default function BentoOverview({
  cards,
  unindexedCount,
  emptyTitle,
  emptySubtitle,
  activeStatus,
  activeTag,
  activeQuery,
}: BentoOverviewProps) {
  const [createError, setCreateError] = useState<string | null>(null);
  const searchParams = useSearchParams();

  const isFiltered = Boolean(activeStatus || activeTag || activeQuery);

  const noteCount = cards.filter((c) => c.type === "NOTE").length;
  const linkCount = cards.filter((c) => c.type === "LINK").length;
  const inboxCount = cards.filter((c) => c.tags.length === 0).length;
  const sharedCount = cards.filter((c) => Boolean(c.shareToken)).length;

  const heading = activeStatus
    ? (STATUS_LABELS[activeStatus] ?? "Overview")
    : activeTag
      ? `#${activeTag}`
      : activeQuery
        ? `Results for "${activeQuery}"`
        : "Overview";

  const quickTiles = [
    {
      label: "Notes",
      subtitle: "Markdown & ideas",
      count: noteCount,
      href: "/dashboard?type=NOTE",
      icon: FileText,
      accentClass: "text-sky-400 bg-sky-400/10 border-sky-400/20",
    },
    {
      label: "Links",
      subtitle: "Saved reader copies",
      count: linkCount,
      href: "/dashboard?type=LINK",
      icon: Link2,
      accentClass: "text-bd-accent bg-bd-accent-soft border-bd-accent/25",
    },
    {
      label: "Inbox",
      subtitle: "Untagged drops",
      count: inboxCount,
      href: "/dashboard?status=inbox",
      icon: Inbox,
      accentClass: "text-amber-400 bg-amber-400/10 border-amber-400/20",
    },
    {
      label: "Shared",
      subtitle: "Public read-only links",
      count: sharedCount,
      href: "/dashboard?status=shared",
      icon: Share2,
      accentClass: "text-emerald-400 bg-emerald-400/10 border-emerald-400/20",
    },
  ];

  return (
    <section className="flex flex-col h-full bg-bd-editor text-bd-text overflow-hidden">
      {/* Top Overview Header */}
      <header className="px-5 md:px-7 py-3 border-b border-bd-border bg-bd-list/50 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <h1 className="text-base font-semibold tracking-tight text-bd-text truncate">
            {heading}
          </h1>
          <span className="text-[11px] font-medium tabular-nums px-2 py-0.5 rounded-full border border-bd-border bg-bd-surface text-bd-text-muted shrink-0">
            {cards.length} {cards.length === 1 ? "card" : "cards"}
          </span>
          {isFiltered && (
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1 text-[11px] text-bd-text-muted hover:text-bd-text px-2 py-0.5 rounded-full border border-bd-border bg-bd-surface/60 hover:bg-bd-surface-hover transition-colors shrink-0"
            >
              <X className="w-3 h-3" />
              <span>Clear</span>
            </Link>
          )}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <DashboardSearchInput
            placeholder="Search cards & meaning..."
            className="flex-1 sm:w-64"
          />
          <AskBrainButton />
          <SortDropdown />
          <NewCardSplitButton onError={setCreateError} />
        </div>
      </header>

      {createError && (
        <div className="px-6 py-2 border-b border-bd-border bg-red-500/10 text-red-400 text-xs flex items-center justify-between gap-2 shrink-0">
          <span>{createError}</span>
          <button
            type="button"
            onClick={() => setCreateError(null)}
            aria-label="Dismiss error"
            className="hover:text-red-300 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Bento Content Area */}
      <div className="flex-1 overflow-y-auto px-5 md:px-7 py-5">
        <div className="max-w-7xl mx-auto space-y-5">
          {unindexedCount > 0 && (
            <div className="[&>div]:mx-0 [&>div]:mt-0">
              <ReindexBanner count={unindexedCount} />
            </div>
          )}

          {/* Quick Library Bento Tiles (Overview home) */}
          {!isFiltered && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {quickTiles.map((tile) => {
                const Icon = tile.icon;
                return (
                  <Link
                    key={tile.label}
                    href={tile.href}
                    className="group rounded-xl border border-bd-border bg-bd-surface/75 hover:bg-bd-surface-hover hover:border-bd-accent/40 p-3.5 transition-colors flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${tile.accentClass}`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-bd-text truncate">
                          {tile.label}
                        </p>
                        <p className="text-[11px] text-bd-text-faint truncate">
                          {tile.subtitle}
                        </p>
                      </div>
                    </div>
                    <span className="text-lg font-semibold tabular-nums text-bd-text shrink-0">
                      {tile.count}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}

          {/* Bento Cards Grid */}
          {cards.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-bd-border bg-bd-surface/40 p-10 text-center">
              <p className="text-sm font-medium text-bd-text">{emptyTitle}</p>
              <p className="text-xs text-bd-text-muted mt-1">{emptySubtitle}</p>
              {isFiltered && (
                <Link
                  href="/dashboard"
                  className="inline-block mt-4 text-xs font-medium text-bd-accent hover:underline"
                >
                  Return to all cards
                </Link>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 auto-rows-fr">
              {cards.map((card, index) => {
                const isFeatured = index % 5 === 0 && index + 1 < cards.length;
                const domain =
                  card.type === "LINK" ? getDomainLabel(card.link) : null;
                const maxTags = isFeatured ? 4 : 2;
                const visibleTags = card.tags.slice(0, maxTags);
                const extraTags = card.tags.length - visibleTags.length;

                return (
                  <Link
                    key={card.id}
                    href={buildDashboardHref(searchParams, {
                      new: null,
                      card: card.id,
                    })}
                    className={`group flex flex-col justify-between gap-3 rounded-2xl border border-bd-border bg-bd-surface/80 hover:bg-bd-surface-hover hover:border-bd-accent/45 p-4 transition-all ${
                      isFeatured ? "md:col-span-2" : ""
                    }`}
                  >
                    <div className="space-y-2.5 min-w-0">
                      {/* Card Meta Top */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md bg-bd-editor border border-bd-border text-bd-text-muted shrink-0">
                            {card.type === "LINK" ? (
                              <Globe className="w-3 h-3 text-bd-accent" />
                            ) : (
                              <FileText className="w-3 h-3 text-sky-400" />
                            )}
                            <span>{card.type}</span>
                          </span>
                          {domain && (
                            <span className="text-[11px] text-bd-text-muted truncate">
                              {domain}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <CardStatusDots card={card} />
                          <span className="text-[11px] text-bd-text-faint tabular-nums">
                            {CARD_DATE_FORMATTER.format(
                              new Date(card.createdAt),
                            )}
                          </span>
                        </div>
                      </div>

                      {/* Title */}
                      <h2
                        className={`font-semibold text-bd-text group-hover:text-bd-accent transition-colors line-clamp-2 ${
                          isFeatured ? "text-base" : "text-sm"
                        }`}
                      >
                        {card.title}
                      </h2>

                      {/* Type-tailored Bento Body */}
                      {card.type === "LINK" ? (
                        card.aiSummary ? (
                          <div className="rounded-xl border border-bd-border/80 bg-bd-editor/70 px-3 py-2.5 space-y-1">
                            <div className="flex items-center gap-1 text-[10px] font-medium text-violet-400">
                              <Sparkles className="w-3 h-3" />
                              <span>AI Summary</span>
                            </div>
                            <p
                              className={`text-xs text-bd-text-muted leading-relaxed ${
                                isFeatured ? "line-clamp-4" : "line-clamp-3"
                              }`}
                            >
                              {card.aiSummary}
                            </p>
                          </div>
                        ) : card.extractedText?.trim() ? (
                          <div
                            className={`pointer-events-none select-none overflow-hidden [mask-image:linear-gradient(to_bottom,black_72%,transparent_100%)] ${
                              isFeatured ? "max-h-36" : "max-h-28"
                            }`}
                          >
                            <MarkdownPreview
                              content={getPreviewMarkdown(card.extractedText)}
                              disableLinks
                              className="bd-card-preview"
                            />
                          </div>
                        ) : (
                          <p className="text-xs text-bd-text-muted truncate">
                            {card.ingestStatus === "PENDING"
                              ? "Fetching readable copy..."
                              : card.link || "Saved link"}
                          </p>
                        )
                      ) : card.content?.trim() ? (
                        <div
                          className={`pointer-events-none select-none overflow-hidden [mask-image:linear-gradient(to_bottom,black_72%,transparent_100%)] ${
                            isFeatured ? "max-h-36" : "max-h-28"
                          }`}
                        >
                          <MarkdownPreview
                            content={getPreviewMarkdown(card.content)}
                            disableLinks
                            className="bd-card-preview"
                          />
                        </div>
                      ) : card.aiSummary ? (
                        <div className="rounded-xl border border-bd-border/80 bg-bd-editor/70 px-3 py-2.5 space-y-1">
                          <div className="flex items-center gap-1 text-[10px] font-medium text-violet-400">
                            <Sparkles className="w-3 h-3" />
                            <span>AI Summary</span>
                          </div>
                          <p
                            className={`text-xs text-bd-text-muted leading-relaxed ${
                              isFeatured ? "line-clamp-3" : "line-clamp-2"
                            }`}
                          >
                            {card.aiSummary}
                          </p>
                        </div>
                      ) : (
                        <p className="text-xs italic text-bd-text-faint">
                          Empty note — click to open editor
                        </p>
                      )}
                    </div>

                    {/* Footer: Tags + Open cue */}
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-bd-border/60">
                      <div className="flex flex-wrap items-center gap-1 min-w-0">
                        {visibleTags.map((tag) => (
                          <span
                            key={tag.id}
                            className="text-[11px] px-2 py-0.5 rounded-full bg-bd-editor border border-bd-border text-bd-text-muted truncate max-w-[130px]"
                          >
                            #{tag.name}
                          </span>
                        ))}
                        {extraTags > 0 && (
                          <span className="text-[11px] text-bd-text-faint">
                            +{extraTags}
                          </span>
                        )}
                      </div>

                      <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-bd-text-faint group-hover:text-bd-accent transition-colors shrink-0">
                        <span>Open</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
