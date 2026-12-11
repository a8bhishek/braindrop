"use client";

import { useState } from "react";
import { CardType } from "./AddCardModal";
import {
  addTagAction,
  removeTagAction,
  retryAiAction,
  retryIngestAction,
  updateCardAction,
} from "@/actions/card";

export type IngestStatus = "NONE" | "PENDING" | "READY" | "FAILED";
export type AiStatus = "NONE" | "PENDING" | "READY" | "FAILED";
export type TagData = { id: string; name: string };

export type CardData = {
  id: string;
  type: CardType;
  title: string;
  content: string | null;
  link: string | null;
  extractedText: string | null;
  ingestStatus: IngestStatus;
  ingestError: string | null;
  aiSummary: string | null;
  aiStatus: AiStatus;
  aiError: string | null;
  tags: TagData[];
  shareToken: string | null;
  createdAt: Date;
};

type CardDetailModalProps = {
  card: CardData;
  onClose: () => void;
};

export default function CardDetailModal({
  card,
  onClose,
}: CardDetailModalProps) {
  const [title, setTitle] = useState(card.title);
  const [content, setContent] = useState(card.content ?? "");
  const [link, setLink] = useState(card.link ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isRetrying, setIsRetrying] = useState(false);
  const [isRetryingAi, setIsRetryingAi] = useState(false);
  const [tagInput, setTagInput] = useState("");
  const [isUpdatingTag, setIsUpdatingTag] = useState(false);

  async function handleRetryAi() {
    if (isRetryingAi) return;
    setError(null);
    setIsRetryingAi(true);
    try {
      const result = await retryAiAction(card.id);
      if (result.error) {
        setError(result.error);
      }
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
      if (result.error) {
        setError(result.error);
      }
    } finally {
      setIsUpdatingTag(false);
    }
  }

  async function handleRetry() {
    if (isRetrying) return;
    setIsRetrying(true);
    try {
      const result = await retryIngestAction(card.id);
      if (result.error) {
        setError(result.error);
        return;
      }
      onClose();
    } finally {
      setIsRetrying(false);
    }
  }

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSaving) return;

    setError(null);
    setIsSaving(true);

    try {
      const result = await updateCardAction(card.id, {
        title,
        content: card.type === "NOTE" ? content : undefined,
        link: card.type === "LINK" ? link : undefined,
      });

      if (result.error) {
        setError(result.error);
        return;
      }

      onClose();
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-neutral-700 bg-neutral-900 p-6 shadow-xl"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-full bg-neutral-800 text-neutral-300 border border-neutral-700">
              {card.type}
            </span>
            {card.shareToken && (
              <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                Shared
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-neutral-400 hover:text-white cursor-pointer"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-neutral-400">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="rounded-lg border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm text-white outline-none focus:border-neutral-500"
            />
          </div>

          {card.type === "NOTE" && (
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-neutral-400">Content</label>
              <textarea
                rows={8}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write your note here..."
                className="rounded-lg border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm text-white outline-none focus:border-neutral-500 resize-y"
              />
            </div>
          )}

          {card.type === "LINK" && (
            <>
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs text-neutral-400">URL</label>
                  {card.link && (
                    <a
                      href={card.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-blue-400 hover:underline"
                    >
                      Open link ↗
                    </a>
                  )}
                </div>
                <input
                  type="text"
                  value={link}
                  onChange={(e) => setLink(e.target.value)}
                  placeholder="https://..."
                  className="rounded-lg border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm text-white outline-none focus:border-neutral-500"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-neutral-400">
                    Saved Reader Copy
                  </span>
                  <button
                    type="button"
                    onClick={handleRetry}
                    disabled={isRetrying || card.ingestStatus === "PENDING"}
                    className="text-xs text-neutral-300 hover:text-white underline disabled:opacity-50 cursor-pointer"
                  >
                    {card.ingestStatus === "PENDING"
                      ? "Fetching..."
                      : card.ingestStatus === "FAILED"
                        ? "Retry fetch"
                        : "Re-fetch page"}
                  </button>
                </div>

                {card.ingestStatus === "PENDING" && (
                  <p className="text-xs text-amber-400 bg-amber-500/10 border border-amber-500/30 rounded-lg p-3">
                    Fetching readable text from this page...
                  </p>
                )}

                {card.ingestStatus === "FAILED" && (
                  <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg p-3">
                    {card.ingestError || "Could not fetch this webpage."}
                  </p>
                )}

                {card.ingestStatus === "READY" && card.extractedText && (
                  <div className="max-h-56 overflow-y-auto rounded-lg border border-neutral-800 bg-neutral-950 p-3 text-xs text-neutral-300 leading-relaxed whitespace-pre-wrap">
                    {card.extractedText}
                  </div>
                )}
              </div>
            </>
          )}

          {card.type === "CANVAS" && (
            <p className="text-sm text-neutral-400 italic">
              Canvas editor coming soon.
            </p>
          )}

          {(card.type === "NOTE" || card.type === "LINK") && (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs text-neutral-400">AI Summary</span>
                <button
                  type="button"
                  onClick={handleRetryAi}
                  disabled={
                    isRetryingAi ||
                    card.aiStatus === "PENDING" ||
                    (card.type === "LINK" && card.ingestStatus !== "READY")
                  }
                  className="text-xs text-neutral-300 hover:text-white underline disabled:opacity-50 cursor-pointer"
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
                <p className="text-xs text-violet-300 bg-violet-500/10 border border-violet-500/30 rounded-lg p-3">
                  Generating summary and tags...
                </p>
              )}

              {card.aiStatus === "FAILED" && (
                <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg p-3">
                  {card.aiError || "Could not generate AI summary."}
                </p>
              )}

              {card.aiStatus === "READY" && card.aiSummary && (
                <p className="text-xs text-neutral-200 bg-neutral-800/70 border border-neutral-700 rounded-lg p-3 leading-relaxed">
                  {card.aiSummary}
                </p>
              )}
            </div>
          )}

          <div className="flex flex-col gap-2">
            <span className="text-xs text-neutral-400">Tags</span>
            {card.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {card.tags.map((tag) => (
                  <span
                    key={tag.id}
                    className="inline-flex items-center gap-1 rounded-full border border-neutral-700 bg-neutral-800 px-2.5 py-0.5 text-xs text-neutral-200"
                  >
                    #{tag.name}
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag.id)}
                      disabled={isUpdatingTag}
                      aria-label={`Remove ${tag.name}`}
                      className="text-neutral-400 hover:text-red-400 cursor-pointer"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddTag();
                  }
                }}
                placeholder="Add a tag (e.g. work, bug)..."
                className="flex-1 rounded-lg border border-neutral-700 bg-neutral-800 px-3 py-1.5 text-xs text-white outline-none focus:border-neutral-500"
              />
              <button
                type="button"
                onClick={handleAddTag}
                disabled={isUpdatingTag || !tagInput.trim()}
                className="rounded-lg border border-neutral-700 bg-neutral-800 px-3 py-1.5 text-xs text-neutral-200 hover:bg-neutral-700 disabled:opacity-50 cursor-pointer"
              >
                Add
              </button>
            </div>
          </div>

          {error && <p className="text-xs text-red-400">{error}</p>}

          <div className="flex items-center justify-between pt-2 border-t border-neutral-800">
            <span className="text-xs text-neutral-500">
              Created {new Date(card.createdAt).toLocaleDateString()}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 rounded-lg text-sm text-neutral-400 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-4 py-1.5 rounded-lg text-sm font-medium bg-white text-black hover:bg-neutral-200 disabled:opacity-50 cursor-pointer"
              >
                {isSaving ? "Saving..." : "Save changes"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
