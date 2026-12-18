"use client";

import { useState } from "react";
import { reindexMissingCardsAction } from "@/actions/card";

export default function ReindexBanner({ count }: { count: number }) {
  const [isIndexing, setIsIndexing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleIndex() {
    if (isIndexing) return;
    setError(null);
    setIsIndexing(true);
    try {
      const result = await reindexMissingCardsAction();
      if (result.error) {
        setError(result.error);
      }
    } finally {
      setIsIndexing(false);
    }
  }

  return (
    <div className="mx-3 mt-3 flex items-center justify-between gap-2 rounded-lg border border-bd-border bg-bd-surface px-3 py-2 text-xs text-bd-text-muted">
      <div className="min-w-0">
        <span>
          {count} {count === 1 ? "card" : "cards"} unindexed
        </span>
        {error && <p className="text-red-400 mt-0.5 truncate">{error}</p>}
      </div>
      <button
        type="button"
        onClick={handleIndex}
        disabled={isIndexing}
        className="shrink-0 rounded-md bg-bd-accent px-2.5 py-1 text-[11px] font-medium text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
      >
        {isIndexing ? "Indexing..." : "Index now"}
      </button>
    </div>
  );
}
