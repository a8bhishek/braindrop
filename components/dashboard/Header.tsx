"use client";

import { useEffect, useRef, useState } from "react";
import AddCardModal, { CardType } from "./AddCardModal";
import Dropdown from "../ui/dropdown";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Search, X, Check } from "lucide-react";

export default function Header() {
  const [selectedType, setSelectedType] = useState<CardType | null>(null);
  const [copied, setCopied] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copiedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentSort = searchParams.get("sort") === "asc" ? "asc" : "desc";

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
    };
  }, []);

  async function handleShare() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  function handleSortChange(sort: "desc" | "asc") {
    const params = new URLSearchParams(searchParams.toString());
    if (sort === "asc") {
      params.set("sort", "asc");
    } else {
      params.delete("sort");
    }
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname);
  }

  function updateSearchUrl(value: string) {
    const params = new URLSearchParams(searchParams.toString());
    const trimmed = value.trim();

    if (trimmed) {
      params.set("q", trimmed);
    } else {
      params.delete("q");
    }

    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname);
  }

  function handleSearchChange(value: string) {
    setQuery(value);

    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    timerRef.current = setTimeout(() => {
      updateSearchUrl(value);
    }, 300);
  }

  function handleClearSearch() {
    setQuery("");
    if (timerRef.current) clearTimeout(timerRef.current);
    updateSearchUrl("");
  }

  return (
    <header className="flex items-center justify-between gap-4 p-4 border-b border-neutral-800">
      <div className="relative flex-1 max-w-sm">
        <Search className="w-4 h-4 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => handleSearchChange(e.target.value)}
          placeholder="Search cards..."
          className="w-full bg-neutral-900 border border-neutral-800 rounded-lg pl-9 pr-8 py-1.5 text-sm text-white placeholder:text-neutral-500 outline-none focus:border-neutral-600 transition-colors"
        />
        {query && (
          <button
            onClick={handleClearSearch}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="flex items-center gap-5">
        <button
          onClick={handleShare}
          className="flex items-center gap-1.5 text-sm cursor-pointer text-neutral-300 hover:text-white"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-green-400" />
              <span className="text-green-400">Copied!</span>
            </>
          ) : (
            "Share"
          )}
        </button>

        <Dropdown
          button={
            <button className="text-sm cursor-pointer hover:text-white">
              + Add
            </button>
          }
          className="right-0 mt-2 w-40 text-sm"
        >
          <div
            onClick={() => setSelectedType("NOTE")}
            className="p-2 hover:bg-neutral-800 rounded cursor-pointer"
          >
            Note
          </div>
          <div
            onClick={() => setSelectedType("LINK")}
            className="p-2 hover:bg-neutral-800 rounded cursor-pointer"
          >
            Link
          </div>
          <div
            onClick={() => setSelectedType("CANVAS")}
            className="p-2 hover:bg-neutral-800 rounded cursor-pointer"
          >
            Canvas
          </div>
        </Dropdown>

        <Dropdown
          button={
            <button
              aria-label="Sort options"
              className="text-sm cursor-pointer text-neutral-300 hover:text-white"
            >
              •••
            </button>
          }
          className="right-0 mt-2 w-40 text-sm"
        >
          <div
            onClick={() => handleSortChange("desc")}
            className="flex items-center justify-between p-2 hover:bg-neutral-800 rounded cursor-pointer"
          >
            <span>Newest first</span>
            {currentSort === "desc" && (
              <Check className="w-3.5 h-3.5 text-white" />
            )}
          </div>
          <div
            onClick={() => handleSortChange("asc")}
            className="flex items-center justify-between p-2 hover:bg-neutral-800 rounded cursor-pointer"
          >
            <span>Oldest first</span>
            {currentSort === "asc" && (
              <Check className="w-3.5 h-3.5 text-white" />
            )}
          </div>
        </Dropdown>
      </div>
      {selectedType && (
        <AddCardModal
          onClose={() => setSelectedType(null)}
          type={selectedType}
        />
      )}
    </header>
  );
}
