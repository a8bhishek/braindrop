"use client";

import { addCardAction } from "@/actions/card";
import { useActionState, useEffect } from "react";

export type CardType = "NOTE" | "LINK" | "CANVAS";

interface AddCardModalProps {
  onClose: () => void;
  type: CardType | null;
}

export default function AddCardModal({ onClose, type }: AddCardModalProps) {
  const [state, formAction, isPending] = useActionState(addCardAction, null);

  useEffect(() => {
    if (state?.success) {
      onClose();
    }
  }, [state, onClose]);

  if (!type) return null;

  return (
    <div className="flex fixed inset-0 bg-black/60 z-50 items-center justify-center p-4">
      <div className="flex flex-col gap-4 bg-neutral-900 border border-neutral-700 p-6 rounded-xl w-full max-w-sm">
        <div className="flex justify-between ">
          <h3>Add New Card</h3>
          <button onClick={onClose} className="cursor-pointer">
            ✕
          </button>
        </div>
        <div>
          <form action={formAction} className="flex flex-col gap-4">
            <input type="hidden" name="type" value={type} />

            <div className="flex flex-col gap-2">
              <label className="text-xs text-neutral-400">
                {type === "LINK" ? "Title (optional — auto-fetched)" : "Title"}
              </label>
              <input
                name="title"
                type="text"
                autoFocus={type !== "LINK"}
                placeholder={
                  type === "LINK"
                    ? "Leave blank to fetch from page..."
                    : "e.g. Project Ideas"
                }
                className="border border-neutral-700 bg-neutral-800 rounded p-2 text-sm"
              />
            </div>

            {type === "LINK" && (
              <div className="flex flex-col gap-1">
                <label className="text-xs text-neutral-400">URL</label>
                <input
                  name="link"
                  type="url"
                  autoFocus={type === "LINK"}
                  // required
                  placeholder="https://..."
                  className="border border-neutral-700 bg-neutral-800 rounded p-2 text-sm"
                />
              </div>
            )}

            {type === "NOTE" && (
              <div className="flex flex-col gap-1">
                <label className="text-xs text-neutral-400">Content</label>
                <textarea
                  name="content"
                  rows={4}
                  placeholder="Write your note here..."
                  className="border border-neutral-700 bg-neutral-800 rounded p-2 text-sm resize-none"
                />
              </div>
            )}

            {(type === "NOTE" || type === "LINK") && (
              <div className="flex flex-col gap-1">
                <label className="text-xs text-neutral-400">
                  Tags (optional, comma-separated)
                </label>
                <input
                  name="tags"
                  type="text"
                  placeholder="e.g. work, bug, react"
                  className="border border-neutral-700 bg-neutral-800 rounded p-2 text-sm"
                />
              </div>
            )}

            {type === "NOTE" && (
              <label className="flex items-center gap-2 text-xs text-neutral-300 cursor-pointer">
                <input
                  type="checkbox"
                  name="autoAi"
                  defaultChecked
                  className="rounded border-neutral-600 bg-neutral-800"
                />
                Auto-summarize &amp; tag with AI
              </label>
            )}

            {state?.error && (
              <p className="text-red-400 text-xs">{state.error}</p>
            )}

            <button
              type="submit"
              disabled={isPending}
              className="mt-2 p-2 rounded-md hover:bg-neutral-300 bg-neutral-200 text-black"
            >
              {isPending ? "Adding..." : "Add"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
