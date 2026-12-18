"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowUpDown, Check, Search, X } from "lucide-react";
import Dropdown from "../ui/dropdown";
import { buildDashboardHref } from "./navigation";

export function DashboardSearchInput({
  placeholder = "Search...",
  className = "",
}: {
  placeholder?: string;
  className?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlQ = searchParams.get("q") ?? "";
  const [query, setQuery] = useState(urlQ);
  const [prevUrlQ, setPrevUrlQ] = useState(urlQ);
  const [pushedQ, setPushedQ] = useState(urlQ);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  if (urlQ !== prevUrlQ) {
    setPrevUrlQ(urlQ);
    if (urlQ !== pushedQ) {
      setPushedQ(urlQ);
      setQuery(urlQ);
    }
  }

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  function updateSearchUrl(value: string) {
    const trimmed = value.trim();
    setPushedQ(trimmed);
    const targetUrl = buildDashboardHref(searchParams, {
      q: trimmed || null,
    });

    if (pathname !== "/dashboard") {
      router.push(targetUrl);
    } else {
      router.replace(targetUrl);
    }
  }

  function handleSearchChange(value: string) {
    setQuery(value);
    if (timerRef.current) clearTimeout(timerRef.current);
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
    <div className={`relative min-w-0 ${className}`}>
      <Search className="w-3.5 h-3.5 text-bd-text-faint absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
      <input
        ref={searchInputRef}
        type="text"
        value={query}
        onChange={(e) => handleSearchChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-bd-editor border border-bd-border rounded-lg pl-8 pr-11 py-1.5 text-xs text-bd-text placeholder:text-bd-text-faint outline-none focus:border-bd-accent transition-colors"
      />
      {query ? (
        <button
          type="button"
          onClick={handleClearSearch}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 -translate-y-1/2 text-bd-text-muted hover:text-bd-text cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      ) : (
        <kbd className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-mono text-bd-text-faint border border-bd-border rounded px-1 py-0.5 pointer-events-none">
          ⌘K
        </kbd>
      )}
    </div>
  );
}

export function SortDropdown() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentSort = searchParams.get("sort") === "asc" ? "asc" : "desc";

  function handleSortChange(sort: "desc" | "asc") {
    router.replace(
      buildDashboardHref(searchParams, {
        sort: sort === "asc" ? "asc" : null,
      }),
    );
  }

  return (
    <Dropdown
      button={
        <button
          type="button"
          aria-label="Sort cards"
          title="Sort cards"
          className="p-1.5 rounded-lg border border-bd-border bg-bd-editor text-bd-text-muted hover:text-bd-text hover:bg-bd-surface-hover cursor-pointer transition-colors"
        >
          <ArrowUpDown className="w-3.5 h-3.5" />
        </button>
      }
      className="top-full right-0 mt-2 w-36 text-xs"
    >
      <div
        onClick={() => handleSortChange("desc")}
        className="flex items-center justify-between p-2 hover:bg-bd-surface-hover rounded cursor-pointer"
      >
        <span>Newest first</span>
        {currentSort === "desc" && <Check className="w-3.5 h-3.5" />}
      </div>
      <div
        onClick={() => handleSortChange("asc")}
        className="flex items-center justify-between p-2 hover:bg-bd-surface-hover rounded cursor-pointer"
      >
        <span>Oldest first</span>
        {currentSort === "asc" && <Check className="w-3.5 h-3.5" />}
      </div>
    </Dropdown>
  );
}
