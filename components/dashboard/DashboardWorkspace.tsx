"use client";

import BentoOverview from "./BentoOverview";
import CardDetailPane from "./CardDetailPane";
import CardListPane from "./CardListPane";
import DraftCardPane from "./DraftCardPane";
import type { CardData } from "./types";

type DashboardWorkspaceProps = {
  cards: CardData[];
  selectedCard: CardData | null;
  hasExplicitCard: boolean;
  showOverview: boolean;
  draftType: "LINK" | null;
  unindexedCount: number;
  emptyTitle: string;
  emptySubtitle: string;
  activeStatus?: string;
  activeTag?: string;
  activeQuery?: string;
};

export default function DashboardWorkspace({
  cards,
  selectedCard,
  hasExplicitCard,
  showOverview,
  draftType,
  unindexedCount,
  emptyTitle,
  emptySubtitle,
  activeStatus,
  activeTag,
  activeQuery,
}: DashboardWorkspaceProps) {
  if (showOverview) {
    return (
      <div className="flex-1 h-full overflow-hidden">
        <BentoOverview
          cards={cards}
          unindexedCount={unindexedCount}
          emptyTitle={emptyTitle}
          emptySubtitle={emptySubtitle}
          activeStatus={activeStatus}
          activeTag={activeTag}
          activeQuery={activeQuery}
        />
      </div>
    );
  }

  const showDetailOnMobile = hasExplicitCard || Boolean(draftType);

  return (
    <div className="flex flex-1 h-full overflow-hidden">
      {/* Pane 2: Card List (hidden on small screens when a card or draft is explicitly open) */}
      <div
        className={`w-full md:w-80 shrink-0 h-full overflow-hidden ${
          showDetailOnMobile ? "hidden md:block" : "block"
        }`}
      >
        <CardListPane
          cards={cards}
          selectedCardId={draftType ? null : (selectedCard?.id ?? null)}
          unindexedCount={unindexedCount}
          emptyTitle={emptyTitle}
          emptySubtitle={emptySubtitle}
        />
      </div>

      {/* Pane 3: Selected Card Reader / Editor or Inline Draft */}
      <div
        className={`flex-1 h-full overflow-hidden ${
          showDetailOnMobile ? "block" : "hidden md:block"
        }`}
      >
        {draftType ? (
          <DraftCardPane key={draftType} />
        ) : selectedCard ? (
          <CardDetailPane key={selectedCard.id} card={selectedCard} />
        ) : (
          <div className="flex flex-col items-center justify-center h-full bg-bd-editor text-bd-text-muted p-6 text-center">
            <p className="text-sm font-medium text-bd-text">
              Select a card to view or edit
            </p>
            <p className="text-xs mt-1">
              Or click + Note in the list header to capture a new note or link.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
