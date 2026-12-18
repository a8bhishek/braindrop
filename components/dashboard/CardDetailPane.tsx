"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Columns2,
  Copy,
  ExternalLink,
  Eye,
  Globe,
  Maximize2,
  Minimize2,
  MoreHorizontal,
  Pencil,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import {
  addTagAction,
  deleteCardAction,
  removeTagAction,
  retryAiAction,
  retryIngestAction,
  shareCardAction,
  unshareCardAction,
  updateCardAction,
} from "@/actions/card";
import Dropdown from "../ui/dropdown";
import { getDomainLabel, isCardDraft } from "./card-utils";
import MarkdownPreview from "./MarkdownPreview";
import NoteEditor, { type EditorMode } from "./NoteEditor";
import type { CardData } from "./types";

function getReadingStats(text: string | null): { words: number; minutes: number } | null {
  if (!text?.trim()) return null;
  const words = text.trim().split(/\s+/).length;
  const minutes = Math.max(1, Math.round(words / 220));
  return { words, minutes };
}

type SaveStatus = "idle" | "unsaved" | "saving" | "saved";
type ReaderSize = "sm" | "md" | "lg";

const WORD_COUNT_FORMATTER = new Intl.NumberFormat("en-US");

export default function CardDetailPane({ card }: { card: CardData }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [title, setTitle] = useState(card.title);
  const [content, setContent] = useState(card.content ?? "");
  const [link, setLink] = useState(card.link ?? "");
  const [prevCardTitle, setPrevCardTitle] = useState(card.title);
  const [prevCardLink, setPrevCardLink] = useState(card.link ?? "");

  const [editorMode, setEditorMode] = useState<EditorMode>("edit");
  const [isZen, setIsZen] = useState(false);
  const [isAiOpen, setIsAiOpen] = useState(
    card.type === "LINK" ||
      card.aiStatus === "PENDING" ||
      card.aiStatus === "FAILED",
  );
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedReader, setCopiedReader] = useState(false);
  const [readerSize, setReaderSize] = useState<ReaderSize>("md");
  const [isRetrying, setIsRetrying] = useState(false);
  const [isRetryingAi, setIsRetryingAi] = useState(false);
  const [tagInput, setTagInput] = useState("");
  const [isUpdatingTag, setIsUpdatingTag] = useState(false);

  const copiedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copiedReaderTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const draftTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reindexTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const isFreshUntitledRef = useRef(
    card.type === "NOTE" && card.title === "Untitled" && !card.content,
  );
  const latestDraftRef = useRef({ title: card.title, content: card.content ?? "" });

  if (card.title !== prevCardTitle) {
    setPrevCardTitle(card.title);
    if (title === prevCardTitle) {
      setTitle(card.title);
    }
  }

  const cardLink = card.link ?? "";
  if (cardLink !== prevCardLink) {
    setPrevCardLink(cardLink);
    if (link === prevCardLink) {
      setLink(cardLink);
    }
  }

  const clearNoteTimers = useCallback(() => {
    if (draftTimerRef.current) {
      clearTimeout(draftTimerRef.current);
      draftTimerRef.current = null;
    }
    if (reindexTimerRef.current) {
      clearTimeout(reindexTimerRef.current);
      reindexTimerRef.current = null;
    }
  }, []);

  const persistCard = useCallback(
    async (options?: { skipReindex?: boolean }) => {
      if (card.type === "NOTE") {
        const nextTitle = latestDraftRef.current.title;
        const nextContent = latestDraftRef.current.content;
        if (!nextTitle.trim()) return;

        setError(null);
        setSaveStatus("saving");
        const result = await updateCardAction(
          card.id,
          { title: nextTitle, content: nextContent },
          options,
        );
        if (result.error) {
          setError(result.error);
          setSaveStatus("unsaved");
          return;
        }
        setSaveStatus("saved");
        return;
      }

      setError(null);
      setSaveStatus("saving");
      const result = await updateCardAction(card.id, {
        title,
        link: card.type === "LINK" ? link : undefined,
      });
      if (result.error) {
        setError(result.error);
        setSaveStatus("unsaved");
        return;
      }
      setSaveStatus("saved");
    },
    [card.id, card.type, link, title],
  );

  useEffect(() => {
    latestDraftRef.current = { title, content };
  }, [title, content]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        clearNoteTimers();
        void persistCard({ skipReindex: false });
      } else if (
        card.type === "NOTE" &&
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === "e"
      ) {
        e.preventDefault();
        setEditorMode((prev) => (prev === "preview" ? "edit" : "preview"));
      } else if (e.key === "Escape" && isZen) {
        setIsZen(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [card.type, clearNoteTimers, isZen, persistCard]);

  useEffect(() => {
    if (isFreshUntitledRef.current) {
      titleInputRef.current?.focus();
      titleInputRef.current?.select();
    }
    return () => {
      clearNoteTimers();
      if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
      if (copiedReaderTimerRef.current) clearTimeout(copiedReaderTimerRef.current);
    };
  }, [clearNoteTimers]);

  function scheduleNoteAutoSave(nextTitle: string, nextContent: string) {
    latestDraftRef.current = { title: nextTitle, content: nextContent };
    setSaveStatus("unsaved");
    clearNoteTimers();

    draftTimerRef.current = setTimeout(() => {
      void persistCard({ skipReindex: true });
    }, 1200);

    reindexTimerRef.current = setTimeout(() => {
      void persistCard({ skipReindex: false });
    }, 8000);
  }

  function handleTitleChange(nextTitle: string) {
    setTitle(nextTitle);
    if (card.type === "NOTE") {
      scheduleNoteAutoSave(nextTitle, content);
    } else {
      setSaveStatus("unsaved");
    }
  }

  function handleNoteContentChange(nextContent: string) {
    setContent(nextContent);
    scheduleNoteAutoSave(title, nextContent);
  }

  function buildBackHref() {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("card");
    const qs = params.toString();
    return qs ? `/dashboard?${qs}` : "/dashboard";
  }

  async function handleShare() {
    if (isSharing) return;
    setError(null);
    setIsSharing(true);
    try {
      const result = await shareCardAction(card.id);
      if (result.error) {
        setError(result.error);
        return;
      }
      if (result.shareToken) {
        const shareUrl = `${window.location.origin}/share/${result.shareToken}`;
        try {
          await navigator.clipboard.writeText(shareUrl);
          setCopied(true);
          if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
          copiedTimerRef.current = setTimeout(() => setCopied(false), 2000);
        } catch {}
      }
    } finally {
      setIsSharing(false);
    }
  }

  async function handleUnshare() {
    if (isSharing) return;
    setError(null);
    setIsSharing(true);
    try {
      const result = await unshareCardAction(card.id);
      if (result.error) {
        setError(result.error);
        return;
      }
      setCopied(false);
    } finally {
      setIsSharing(false);
    }
  }

  async function handleDelete() {
    if (isDeleting) return;
    setError(null);
    setIsDeleting(true);
    try {
      const result = await deleteCardAction(card.id);
      if (result.error) {
        setError(result.error);
        return;
      }
      router.replace(buildBackHref());
    } finally {
      setIsDeleting(false);
    }
  }

  async function handleRetryIngest() {
    if (isRetrying) return;
    setError(null);
    setIsRetrying(true);
    try {
      const result = await retryIngestAction(card.id);
      if (result.error) setError(result.error);
    } finally {
      setIsRetrying(false);
    }
  }

  async function handleCopyReaderText() {
    if (!card.extractedText) return;
    try {
      await navigator.clipboard.writeText(card.extractedText);
      setCopiedReader(true);
      if (copiedReaderTimerRef.current) clearTimeout(copiedReaderTimerRef.current);
      copiedReaderTimerRef.current = setTimeout(() => setCopiedReader(false), 2000);
    } catch {}
  }

  async function handleRetryAi() {
    if (isRetryingAi) return;
    setError(null);
    setIsAiOpen(true);
    setIsRetryingAi(true);
    try {
      const result = await retryAiAction(card.id);
      if (result.error) setError(result.error);
    } finally {
      setIsRetryingAi(false);
    }
  }

  async function handleAddTag() {
    if (isUpdatingTag || !tagInput.trim()) return;
    setError(null);
    setIsUpdatingTag(true);
    try {
      const result = await addTagAction(card.id, tagInput);
      if (result.error) {
        setError(result.error);
        return;
      }
      setTagInput("");
    } finally {
      setIsUpdatingTag(false);
    }
  }

  async function handleRemoveTag(tagId: string) {
    if (isUpdatingTag) return;
    setError(null);
    setIsUpdatingTag(true);
    try {
      const result = await removeTagAction(card.id, tagId);
      if (result.error) setError(result.error);
    } finally {
      setIsUpdatingTag(false);
    }
  }

  return (
    <section
      className={`flex flex-col h-full bg-bd-editor text-bd-text overflow-hidden ${
        isZen ? "fixed inset-0 z-50" : ""
      }`}
    >
      {/* Row 1: Inkdrop Slim Top Header Bar */}
      <div className="px-4 py-2 flex items-center justify-between gap-3 shrink-0">
        {/* Left: Back (mobile), Expand/Focus, Save indicator */}
        <div className="flex items-center gap-2 min-w-0">
          {!isZen && (
            <Link
              href={buildBackHref()}
              className="md:hidden inline-flex items-center gap-1 text-xs text-bd-text-muted hover:text-bd-text mr-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
            </Link>
          )}

          <button
            type="button"
            onClick={() => setIsZen((prev) => !prev)}
            title={isZen ? "Exit focus mode (Esc)" : "Focus mode"}
            aria-label={isZen ? "Exit focus mode" : "Focus mode"}
            className="p-1.5 rounded-md text-bd-text-muted hover:text-bd-text hover:bg-bd-surface-hover cursor-pointer transition-colors"
          >
            {isZen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>

          {saveStatus !== "idle" && (
            <span className="inline-flex items-center gap-1 text-xs text-bd-text-faint">
              {saveStatus === "saved" && (
                <Check className="w-3 h-3 text-emerald-400" />
              )}
              <span>
                {saveStatus === "saving"
                  ? "Saving..."
                  : saveStatus === "unsaved"
                    ? "Unsaved"
                    : "Saved"}
              </span>
            </span>
          )}
        </div>

        {/* Center: [ Edit | Split | Preview ] segmented pill (Notes only) */}
        {card.type === "NOTE" && (
          <div className="inline-flex items-center rounded-lg border border-bd-border bg-bd-surface/60 p-0.5">
            <button
              type="button"
              onClick={() => setEditorMode("edit")}
              title="Edit mode (⌘E)"
              aria-label="Edit mode"
              className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                editorMode === "edit"
                  ? "bg-bd-surface-hover text-bd-text shadow-xs"
                  : "text-bd-text-muted hover:text-bd-text"
              }`}
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setEditorMode("split")}
              title="Side-by-side split mode"
              aria-label="Split mode"
              className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                editorMode === "split"
                  ? "bg-bd-surface-hover text-bd-text shadow-xs"
                  : "text-bd-text-muted hover:text-bd-text"
              }`}
            >
              <Columns2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setEditorMode("preview")}
              title="Preview mode (⌘E)"
              aria-label="Preview mode"
              className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                editorMode === "preview"
                  ? "bg-bd-surface-hover text-bd-text shadow-xs"
                  : "text-bd-text-muted hover:text-bd-text"
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Right: Share + Overflow Menu */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleShare}
            disabled={isSharing}
            className="px-2.5 py-1 rounded-md text-xs border border-bd-border bg-bd-surface/60 hover:bg-bd-surface-hover text-bd-text cursor-pointer disabled:opacity-50"
          >
            {copied ? "Copied!" : card.shareToken ? "Copy link" : "Share"}
          </button>

          <Dropdown
            button={
              <button
                type="button"
                aria-label="Card actions"
                className="p-1.5 rounded-md text-bd-text-muted hover:text-bd-text hover:bg-bd-surface-hover cursor-pointer"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
            }
            className="top-full right-0 mt-1.5 w-44 text-xs"
          >
            <div
              onClick={() => {
                clearNoteTimers();
                void persistCard({ skipReindex: false });
              }}
              className="p-2 hover:bg-bd-surface-hover rounded cursor-pointer"
            >
              {card.type === "NOTE" ? "Save & Index (⌘S)" : "Save changes (⌘S)"}
            </div>
            {(card.type === "NOTE" || card.type === "LINK") && (
              <div
                onClick={handleRetryAi}
                className="p-2 hover:bg-bd-surface-hover rounded cursor-pointer"
              >
                {card.aiSummary ? "Regenerate AI" : "Generate AI"}
              </div>
            )}
            {card.type === "LINK" && (
              <div
                onClick={handleRetryIngest}
                className="p-2 hover:bg-bd-surface-hover rounded cursor-pointer"
              >
                {card.ingestStatus === "FAILED"
                  ? "Retry fetch"
                  : "Re-fetch page"}
              </div>
            )}
            {card.shareToken && (
              <div
                onClick={handleUnshare}
                className="p-2 hover:bg-bd-surface-hover rounded cursor-pointer text-amber-400"
              >
                Stop sharing
              </div>
            )}
            <div
              onClick={handleDelete}
              className="p-2 hover:bg-bd-surface-hover rounded cursor-pointer text-red-400"
            >
              {isDeleting ? "Deleting..." : "Delete"}
            </div>
          </Dropdown>
        </div>
      </div>

      {/* Row 2 & 3: Borderless Title + Single Inline Metadata Line */}
      <div className="px-6 md:px-9 pt-3 pb-3 border-b border-bd-border shrink-0">
        <input
          ref={titleInputRef}
          type="text"
          value={title}
          onChange={(e) => handleTitleChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (card.type === "NOTE") {
                const editorContent = e.currentTarget
                  .closest("section")
                  ?.querySelector<HTMLElement>(".cm-content");
                editorContent?.focus();
              } else {
                void persistCard({ skipReindex: false });
              }
            }
          }}
          placeholder="Untitled"
          className="w-full text-2xl font-bold bg-transparent text-bd-text placeholder:text-bd-text-faint outline-none"
        />

        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-bd-surface border border-bd-border text-bd-text-muted">
            {card.type}
          </span>

          {card.shareToken && (
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              Shared
            </span>
          )}

          {isCardDraft({ type: card.type, title, content }) && (
            <span className="inline-flex items-center gap-1.5 text-[11px] px-2 py-0.5 rounded-full bg-yellow-500/10 text-yellow-400 border border-yellow-500/30">
              <span className="w-1.5 h-1.5 rounded-full bg-yellow-400" />
              Draft
            </span>
          )}

          {(card.type === "NOTE" || card.type === "LINK") && (
            <button
              type="button"
              onClick={() => setIsAiOpen((prev) => !prev)}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs cursor-pointer transition-colors ${
                card.aiStatus === "PENDING"
                  ? "border-violet-500/40 bg-violet-500/15 text-violet-300"
                  : card.aiStatus === "FAILED"
                    ? "border-red-500/40 bg-red-500/10 text-red-400"
                    : isAiOpen
                      ? "border-bd-accent/50 bg-bd-accent-soft text-bd-text"
                      : "border-bd-border bg-bd-surface text-bd-text-muted hover:text-bd-text"
              }`}
            >
              <Sparkles className="w-3 h-3 text-violet-400" />
              <span>
                {card.aiStatus === "PENDING" ? "AI..." : "AI Summary"}
              </span>
            </button>
          )}

          {card.tags.map((tag) => (
            <span
              key={tag.id}
              className="inline-flex items-center gap-1 rounded-full border border-bd-border bg-bd-surface px-2.5 py-0.5 text-xs text-bd-text-muted"
            >
              #{tag.name}
              <button
                type="button"
                onClick={() => handleRemoveTag(tag.id)}
                disabled={isUpdatingTag}
                aria-label={`Remove ${tag.name}`}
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
              if (e.key === "Enter") {
                e.preventDefault();
                void handleAddTag();
              }
            }}
            placeholder="+ Add tags..."
            className="w-24 focus:w-36 transition-all bg-transparent px-1.5 py-0.5 text-xs text-bd-text placeholder:text-bd-text-faint outline-none"
          />
          {tagInput.trim() && (
            <button
              type="button"
              onClick={handleAddTag}
              disabled={isUpdatingTag}
              className="text-xs text-bd-accent hover:underline cursor-pointer"
            >
              Add
            </button>
          )}
        </div>

        {/* Link URL bar (LINK cards only — matches shared card surface style) */}
        {card.type === "LINK" && (
          <div className="mt-3.5 flex items-center gap-2.5 rounded-xl border border-bd-border bg-bd-surface/50 focus-within:bg-bd-surface/80 focus-within:border-bd-accent/60 px-3.5 py-2.5 transition-colors">
            <Globe className="w-4 h-4 text-bd-accent shrink-0" />
            <input
              type="url"
              value={link}
              onChange={(e) => {
                setLink(e.target.value);
                setSaveStatus("unsaved");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void persistCard({ skipReindex: false });
                }
              }}
              placeholder="https://..."
              className="flex-1 min-w-0 bg-transparent text-sm text-bd-accent placeholder:text-bd-text-faint outline-none"
            />
            {saveStatus === "unsaved" && (
              <button
                type="button"
                onClick={() => void persistCard({ skipReindex: false })}
                className="px-2.5 py-1 rounded-md bg-bd-accent text-white text-[11px] font-medium hover:opacity-90 cursor-pointer shrink-0 transition-opacity"
              >
                Save URL
              </button>
            )}
            {card.link && (
              <a
                href={card.link}
                target="_blank"
                rel="noopener noreferrer"
                title="Open original page"
                aria-label="Open original page"
                className="p-1 rounded-md text-bd-text-faint hover:text-bd-text hover:bg-bd-surface-hover shrink-0 transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            )}
          </div>
        )}

        {/* Collapsible AI Summary Strip (only visible when toggled open or pending/failed) */}
        {isAiOpen && (card.type === "NOTE" || card.type === "LINK") && (
          <div className="mt-3 rounded-xl bg-bd-surface/60 border border-bd-border px-4 py-3 flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-bd-text">AI Summary</span>
              <button
                type="button"
                onClick={handleRetryAi}
                disabled={
                  isRetryingAi ||
                  (card.type === "LINK" && card.ingestStatus !== "READY")
                }
                className="text-bd-accent hover:underline disabled:opacity-50 cursor-pointer"
              >
                {card.aiStatus === "PENDING"
                  ? "Summarizing..."
                  : card.aiStatus === "FAILED"
                    ? "Retry AI"
                    : card.aiSummary
                      ? "Regenerate"
                      : "Generate AI"}
              </button>
            </div>
            {card.aiStatus === "PENDING" && (
              <p className="text-xs text-violet-400">
                Generating summary and topic tags...
              </p>
            )}
            {card.aiStatus === "FAILED" && (
              <p className="text-xs text-red-400">
                {card.aiError || "Could not generate AI summary."}
              </p>
            )}
            {card.aiStatus === "READY" && card.aiSummary && (
              <p className="text-xs text-bd-text-muted leading-relaxed">
                {card.aiSummary}
              </p>
            )}
            {card.aiStatus === "NONE" && !card.aiSummary && (
              <p className="text-xs text-bd-text-faint">
                Click Generate AI to create a concise summary and tags.
              </p>
            )}
          </div>
        )}

        {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
      </div>

      {/* Row 4: Full-Bleed Borderless Content Canvas */}
      {card.type === "NOTE" && (
        <NoteEditor
          value={content}
          onChange={handleNoteContentChange}
          mode={editorMode}
        />
      )}

      {card.type === "LINK" &&
        (() => {
          const domain = getDomainLabel(card.link);
          const stats = getReadingStats(card.extractedText);
          return (
            <div className="flex-1 overflow-y-auto px-6 md:px-9 py-6">
              <div className={`max-w-[68ch] ${isZen ? "mx-auto" : ""}`}>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-6 border-b border-bd-border">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-bd-text-faint">
                    <span className="font-semibold uppercase tracking-wider text-bd-text-muted">
                      Saved Reader Copy
                    </span>
                    {domain && (
                      <>
                        <span>•</span>
                        <span>{domain}</span>
                      </>
                    )}
                    {stats && (
                      <>
                        <span>•</span>
                        <span>{stats.minutes} min read</span>
                        <span>•</span>
                        <span>{WORD_COUNT_FORMATTER.format(stats.words)} words</span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {card.extractedText && (
                      <div className="inline-flex items-center rounded-md border border-bd-border bg-bd-surface/50 p-0.5">
                        <button
                          type="button"
                          onClick={() =>
                            setReaderSize((s) =>
                              s === "lg" ? "md" : "sm",
                            )
                          }
                          disabled={readerSize === "sm"}
                          title="Decrease text size"
                          aria-label="Decrease reader text size"
                          className="px-1.5 py-0.5 rounded text-[11px] font-medium text-bd-text-muted hover:text-bd-text hover:bg-bd-surface-hover cursor-pointer disabled:opacity-40 disabled:cursor-default transition-colors"
                        >
                          A-
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setReaderSize((s) =>
                              s === "sm" ? "md" : "lg",
                            )
                          }
                          disabled={readerSize === "lg"}
                          title="Increase text size"
                          aria-label="Increase reader text size"
                          className="px-1.5 py-0.5 rounded text-[11px] font-medium text-bd-text-muted hover:text-bd-text hover:bg-bd-surface-hover cursor-pointer disabled:opacity-40 disabled:cursor-default transition-colors"
                        >
                          A+
                        </button>
                      </div>
                    )}
                    {card.extractedText && (
                      <button
                        type="button"
                        onClick={handleCopyReaderText}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] text-bd-text-muted hover:text-bd-text hover:bg-bd-surface-hover cursor-pointer transition-colors"
                      >
                        {copiedReader ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>{copiedReader ? "Copied" : "Copy"}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleRetryIngest}
                      disabled={isRetrying}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] text-bd-text-muted hover:text-bd-text hover:bg-bd-surface-hover cursor-pointer disabled:opacity-50 transition-colors"
                    >
                      <RefreshCw
                        className={`w-3 h-3 ${isRetrying ? "animate-spin" : ""}`}
                      />
                      <span>
                        {card.ingestStatus === "FAILED" ? "Retry fetch" : "Re-fetch"}
                      </span>
                    </button>
                  </div>
                </div>

                {card.ingestStatus === "PENDING" && (
                  <div className="space-y-3 animate-pulse">
                    <p className="text-xs text-amber-400">
                      Fetching readable article from webpage...
                    </p>
                    <div className="h-5 w-2/3 rounded bg-bd-surface" />
                    <div className="h-3.5 w-full rounded bg-bd-surface" />
                    <div className="h-3.5 w-11/12 rounded bg-bd-surface" />
                    <div className="h-3.5 w-4/5 rounded bg-bd-surface" />
                    <div className="pt-2 h-3.5 w-full rounded bg-bd-surface" />
                    <div className="h-3.5 w-5/6 rounded bg-bd-surface" />
                  </div>
                )}

                {card.ingestStatus === "FAILED" && (
                  <div className="rounded-lg border border-red-500/30 bg-red-500/5 px-4 py-3.5 flex flex-col gap-2">
                    <p className="text-xs text-red-400">
                      {card.ingestError || "Could not fetch this webpage."}
                    </p>
                    <div className="flex items-center gap-3 text-[11px]">
                      <button
                        type="button"
                        onClick={handleRetryIngest}
                        disabled={isRetrying}
                        className="text-bd-accent hover:underline cursor-pointer disabled:opacity-50"
                      >
                        Try again
                      </button>
                      {card.link && (
                        <a
                          href={card.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-bd-text-muted hover:text-bd-text hover:underline"
                        >
                          Open original page ↗
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {card.ingestStatus === "READY" && card.extractedText && (
                  <MarkdownPreview
                    content={card.extractedText}
                    emptyFallback="No readable article text extracted — try Re-fetch or open the original link."
                    className={`bd-reader bd-reader-${readerSize}`}
                  />
                )}

                {card.ingestStatus === "READY" && !card.extractedText && (
                  <p className="text-xs text-bd-text-faint italic">
                    No readable article text found on this page — try Re-fetch or open the original link.
                  </p>
                )}
              </div>
            </div>
          );
        })()}

      {card.type === "CANVAS" && (
        <div className="flex-1 flex items-center justify-center p-6 text-sm text-bd-text-muted">
          This card format is not supported in the workspace.
        </div>
      )}
    </section>
  );
}
