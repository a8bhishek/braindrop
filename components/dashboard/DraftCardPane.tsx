"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Globe } from "lucide-react";
import { addCardAction } from "@/actions/card";
import { buildClearDraftHref, buildCreatedCardHref } from "./navigation";

export default function DraftCardPane() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [state, formAction, isPending] = useActionState(addCardAction, null);

  const [title, setTitle] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");

  const searchParamsRef = useRef(searchParams);
  useEffect(() => {
    searchParamsRef.current = searchParams;
  });

  const closeHref = buildClearDraftHref(searchParams);

  useEffect(() => {
    if (state?.success && state.cardId) {
      router.replace(
        buildCreatedCardHref(searchParamsRef.current, state.cardId, "LINK"),
      );
    }
  }, [router, state]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        router.replace(buildClearDraftHref(searchParamsRef.current));
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [router]);

  function addDraftTags(raw: string) {
    const incoming = raw
      .split(",")
      .map((part) => part.trim().toLowerCase().replace(/^#+/, ""))
      .filter(Boolean);
    if (incoming.length === 0) return;

    setTags((prev) => {
      const next = [...prev];
      for (const item of incoming) {
        if (!next.includes(item)) {
          next.push(item);
        }
      }
      return next;
    });
    setTagInput("");
  }

  function removeDraftTag(tagToRemove: string) {
    setTags((prev) => prev.filter((item) => item !== tagToRemove));
  }

  const combinedTags = [
    ...tags,
    ...tagInput
      .split(",")
      .map((part) => part.trim().toLowerCase().replace(/^#+/, ""))
      .filter(Boolean),
  ].join(",");

  return (
    <form
      action={formAction}
      className="flex flex-col h-full bg-bd-editor text-bd-text overflow-hidden"
    >
      <input type="hidden" name="type" value="LINK" />
      <input type="hidden" name="tags" value={combinedTags} />

      {/* Slim Top Header Bar matching CardDetailPane */}
      <div className="px-4 py-2 flex items-center justify-between gap-3 border-b border-bd-border shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Link
            href={closeHref}
            className="md:hidden inline-flex items-center gap-1 text-xs text-bd-text-muted hover:text-bd-text mr-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
          </Link>
          <span className="text-xs font-medium text-bd-text-muted">
            New Link
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={closeHref}
            className="px-2.5 py-1 rounded-md text-xs text-bd-text-muted hover:text-bd-text hover:bg-bd-surface-hover transition-colors"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={isPending}
            className="px-3 py-1 rounded-md text-xs font-medium bg-bd-accent text-white hover:opacity-90 disabled:opacity-50 cursor-pointer transition-opacity"
          >
            {isPending ? "Saving..." : "Save Link"}
          </button>
        </div>
      </div>

      {/* Inline Capture Canvas */}
      <div className="flex-1 overflow-y-auto px-6 md:px-9 py-6">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 pb-3 border-b border-bd-border focus-within:border-bd-accent transition-colors">
            <Globe className="w-4 h-4 text-bd-accent shrink-0" />
            <input
              name="link"
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              autoFocus
              required
              placeholder="Paste URL (https://...) and press Enter..."
              className="w-full bg-transparent text-base text-bd-accent placeholder:text-bd-text-faint outline-none"
            />
          </div>

          <input
            name="title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title (optional — auto-fetched from page)"
            className="mt-5 w-full text-2xl font-bold bg-transparent text-bd-text placeholder:text-bd-text-faint outline-none"
          />

          {/* Inline Type Badge & Tags */}
          <div className="mt-3 pb-4 border-b border-bd-border flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-bd-surface border border-bd-border text-bd-text-muted">
              LINK
            </span>

            {tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 rounded-full border border-bd-border bg-bd-surface px-2.5 py-0.5 text-xs text-bd-text-muted"
              >
                #{tag}
                <button
                  type="button"
                  onClick={() => removeDraftTag(tag)}
                  aria-label={`Remove ${tag}`}
                  className="hover:text-red-400 cursor-pointer ml-0.5"
                >
                  ×
                </button>
              </span>
            ))}

            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === ",") {
                  if (tagInput.trim()) {
                    e.preventDefault();
                    addDraftTags(tagInput);
                  }
                }
              }}
              placeholder="+ Add tags..."
              className="w-28 focus:w-40 transition-all bg-transparent px-1.5 py-0.5 text-xs text-bd-text placeholder:text-bd-text-faint outline-none"
            />
          </div>

          {state?.error && (
            <p className="mt-3 text-xs text-red-400">{state.error}</p>
          )}

          <p className="mt-5 text-xs text-bd-text-faint leading-relaxed">
            Press Enter to save. BrainDrop will extract the readable page,
            generate an AI summary &amp; tags, and index it for hybrid search.
          </p>
        </div>
      </div>
    </form>
  );
}
