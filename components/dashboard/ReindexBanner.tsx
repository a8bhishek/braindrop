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
    <div className="mb-4 flex items-center justify-between gap-4 rounded-xl border border-neutral-800 bg-neutral-900/70 px-4 py-2.5 text-xs text-neutral-300">
      <div>
        <span>
          {count} {count === 1 ? "card is" : "cards are"} not indexed for
          semantic search yet.
        </span>
        {error && <span className="ml-2 text-red-400">{error}</span>}
      </div>
      <button
        type="button"
        onClick={handleIndex}
        disabled={isIndexing}
        className="shrink-0 rounded-lg bg-neutral-200 px-3 py-1 font-medium text-black hover:bg-neutral-300 disabled:opacity-50 cursor-pointer"
      >
        {isIndexing ? "Indexing..." : "Index now"}
      </button>
    </div>
  );
}
