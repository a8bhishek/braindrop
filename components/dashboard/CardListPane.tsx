"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { X } from "lucide-react";
import {
  CARD_DATE_FORMATTER,
  getCardSnippet,
} from "./card-utils";
import CardStatusDots from "./CardStatusDots";
import {
  DashboardSearchInput,
  SortDropdown,
} from "./DashboardSearchControls";
import { buildDashboardHref } from "./navigation";
import NewCardSplitButton from "./NewCardSplitButton";
import ReindexBanner from "./ReindexBanner";
import type { CardData } from "./types";

type CardListPaneProps = {
  cards: CardData[];
  selectedCardId: string | null;
  unindexedCount: number;
  emptyTitle: string;
  emptySubtitle: string;
};

export default function CardListPane({
  cards,
  selectedCardId,
  unindexedCount,
  emptyTitle,
  emptySubtitle,
}: CardListPaneProps) {
  const [createError, setCreateError] = useState<string | null>(null);
  const searchParams = useSearchParams();

  return (
    <section className="flex flex-col h-full bg-bd-list border-r border-bd-border">
      {/* Pane 2 Top Bar: Search, Sort, + Drop */}
      <div className="p-3 border-b border-bd-border flex items-center gap-2">
        <DashboardSearchInput className="flex-1" />
        <SortDropdown />
        <NewCardSplitButton onError={setCreateError} />
      </div>

      {createError && (
        <div className="px-3 py-2 border-b border-bd-border bg-red-500/10 text-red-400 text-xs flex items-center justify-between gap-2">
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

      {unindexedCount > 0 && <ReindexBanner count={unindexedCount} />}

      {/* Scrollable Card List */}
      <div className="flex-1 overflow-y-auto divide-y divide-bd-border">
        {cards.length === 0 ? (
          <div className="p-6 text-center text-bd-text-muted mt-8">
            <p className="text-sm font-medium text-bd-text">{emptyTitle}</p>
            <p className="text-xs mt-1">{emptySubtitle}</p>
          </div>
        ) : (
          cards.map((card) => {
            const isSelected = card.id === selectedCardId;
            const snippet = getCardSnippet(card);

            return (
              <Link
                key={card.id}
                href={buildDashboardHref(searchParams, {
                  new: null,
                  card: card.id,
                })}
                className={`block px-3.5 py-3 transition-colors border-l-2 ${
                  isSelected
                    ? "bg-bd-active-row border-l-bd-accent"
                    : "border-l-transparent hover:bg-bd-surface-hover/50"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-medium text-bd-text truncate">
                    {card.title}
                  </h3>
                  <div className="pt-1.5 shrink-0">
                    <CardStatusDots card={card} />
                  </div>
                </div>

                {snippet && (
                  <p className="text-xs text-bd-text-muted mt-1 line-clamp-2 leading-relaxed">
                    {snippet}
                  </p>
                )}

                <div className="flex items-center justify-between gap-2 mt-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-bd-surface border border-bd-border text-bd-text-muted">
                      {card.type}
                    </span>
                    {card.tags[0] && (
                      <span className="text-[11px] text-bd-text-muted truncate">
                        #{card.tags[0].name}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-bd-text-faint shrink-0">
                    {CARD_DATE_FORMATTER.format(new Date(card.createdAt))}
                  </span>
                </div>
              </Link>
            );
          })
        )}
      </div>
    </section>
  );
}
