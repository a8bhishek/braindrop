"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FileText, Link2, Send, Sparkles, X } from "lucide-react";
import type { AskSource } from "@/app/api/ask/route";

type StreamEvent =
  | { type: "sources"; sources: AskSource[] }
  | { type: "delta"; text: string }
  | { type: "error"; error: string };

type AskBrainButtonProps = {
  variant?: "header" | "sidebar";
  collapsed?: boolean;
};

export default function AskBrainButton({
  variant = "header",
  collapsed = false,
}: AskBrainButtonProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [sources, setSources] = useState<AskSource[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isAsking, setIsAsking] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  function handleClose() {
    abortRef.current?.abort();
    setIsAsking(false);
    setIsOpen(false);
  }

  function handleOpenSource(cardId: string) {
    handleClose();
    router.push(`/dashboard?card=${encodeURIComponent(cardId)}`);
  }

  async function handleAsk(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = question.trim();
    if (trimmed.length < 3 || isAsking) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setError(null);
    setAnswer("");
    setSources([]);
    setIsAsking(true);

    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: trimmed }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        setError(data?.error ?? "Failed to get an answer.");
        return;
      }

      if (!res.body) {
        setError("Streaming response was empty.");
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line) continue;

          const event = JSON.parse(line) as StreamEvent;
          if (event.type === "sources") {
            setSources(event.sources);
          } else if (event.type === "delta") {
            setAnswer((prev) => prev + event.text);
          } else if (event.type === "error") {
            setError(event.error);
          }
        }
      }

      if (buffer.trim()) {
        const event = JSON.parse(buffer.trim()) as StreamEvent;
        if (event.type === "delta") {
          setAnswer((prev) => prev + event.text);
        } else if (event.type === "error") {
          setError(event.error);
        }
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      setError("Network error while asking your brain.");
    } finally {
      setIsAsking(false);
    }
  }

  return (
    <>
      {variant === "sidebar" ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          title={collapsed ? "Ask Brain" : undefined}
          className={`w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-sm border border-bd-border bg-bd-surface/60 text-bd-text hover:bg-bd-surface-hover transition-colors cursor-pointer ${
            collapsed ? "justify-center" : ""
          }`}
        >
          <Sparkles className="w-4 h-4 text-bd-accent shrink-0" />
          {!collapsed && (
            <span className="truncate font-medium">Ask Brain</span>
          )}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-bd-border bg-bd-editor text-xs font-medium text-bd-text hover:bg-bd-surface-hover cursor-pointer transition-colors shrink-0"
        >
          <Sparkles className="w-3.5 h-3.5 text-bd-accent" />
          <span>Ask Brain</span>
        </button>
      )}

      {isOpen && (
        <div
          onClick={handleClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl border border-bd-border bg-bd-editor text-bd-text shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-bd-border bg-bd-list/60">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-bd-accent" />
                <h2 className="text-sm font-semibold">Ask Your Brain</h2>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close Ask Brain"
                className="p-1 rounded-md text-bd-text-muted hover:text-bd-text hover:bg-bd-surface-hover cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleAsk}
              className="p-4 border-b border-bd-border flex gap-2"
            >
              <input
                type="text"
                autoFocus
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask a question across your saved notes & links..."
                className="flex-1 rounded-lg border border-bd-border bg-bd-surface px-3 py-2 text-sm text-bd-text placeholder:text-bd-text-faint outline-none focus:border-bd-accent"
              />
              <button
                type="submit"
                disabled={isAsking || question.trim().length < 3}
                className="inline-flex items-center gap-1.5 rounded-lg bg-bd-accent px-3.5 py-2 text-xs font-medium text-white hover:opacity-90 disabled:opacity-50 cursor-pointer shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isAsking ? "Thinking..." : "Ask"}</span>
              </button>
            </form>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {!answer && !error && !isAsking && (
                <p className="text-xs text-bd-text-muted">
                  Answers are grounded strictly in your saved notes and links,
                  with clickable citations.
                </p>
              )}

              {error && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-400">
                  {error}
                </div>
              )}

              {(answer || isAsking) && (
                <div className="text-sm leading-relaxed whitespace-pre-wrap text-bd-text">
                  {answer || "Searching your notes..."}
                </div>
              )}

              {sources.length > 0 && (
                <div className="pt-3 border-t border-bd-border space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-bd-text-faint">
                    Sources ({sources.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {sources.map((src) => (
                      <button
                        key={src.cardId}
                        type="button"
                        onClick={() => handleOpenSource(src.cardId)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-bd-border bg-bd-surface px-2.5 py-1.5 text-xs text-bd-text hover:border-bd-accent hover:bg-bd-surface-hover cursor-pointer transition-colors"
                      >
                        <span className="font-semibold text-bd-accent">
                          [{src.index}]
                        </span>
                        {src.cardType === "LINK" ? (
                          <Link2 className="w-3 h-3 text-bd-text-muted shrink-0" />
                        ) : (
                          <FileText className="w-3 h-3 text-bd-text-muted shrink-0" />
                        )}
                        <span className="truncate max-w-52">
                          {src.cardTitle}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
