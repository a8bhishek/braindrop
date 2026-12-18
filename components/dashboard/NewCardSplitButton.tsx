"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, FileText, Link2, Plus } from "lucide-react";
import { createQuickNoteAction } from "@/actions/card";
import Dropdown from "../ui/dropdown";
import { buildCreatedCardHref, buildDashboardHref } from "./navigation";

type NewCardSplitButtonProps = {
  onError?: (message: string | null) => void;
};

export default function NewCardSplitButton({
  onError,
}: NewCardSplitButtonProps) {
  const [isCreatingNote, setIsCreatingNote] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();

  const activeFilterType = searchParams.get("type");
  const primaryNewType: "NOTE" | "LINK" =
    activeFilterType === "LINK" ? "LINK" : "NOTE";

  const primaryLabel = primaryNewType === "LINK" ? "Link" : "Note";

  async function handleNewAction(type: "NOTE" | "LINK") {
    onError?.(null);

    if (type === "NOTE") {
      if (isCreatingNote) return;
      setIsCreatingNote(true);
      try {
        const result = await createQuickNoteAction();
        if (result?.error) {
          onError?.(result.error);
          return;
        }
        if (result?.cardId) {
          router.replace(
            buildCreatedCardHref(searchParams, result.cardId, "NOTE"),
          );
        }
      } finally {
        setIsCreatingNote(false);
      }
      return;
    }

    router.replace(buildDashboardHref(searchParams, { card: null, new: type }));
  }

  return (
    <div className="inline-flex items-stretch rounded-lg bg-bd-accent text-white shrink-0">
      <button
        type="button"
        disabled={isCreatingNote}
        onClick={() => void handleNewAction(primaryNewType)}
        title={`New ${primaryNewType.toLowerCase()}`}
        className="flex items-center gap-1 pl-2.5 pr-2 py-1.5 text-xs font-medium hover:bg-black/10 rounded-l-lg cursor-pointer disabled:opacity-60 transition-colors"
      >
        <Plus className="w-3.5 h-3.5" />
        <span>{isCreatingNote ? "..." : primaryLabel}</span>
      </button>
      <div className="w-px bg-white/20 my-1" />
      <Dropdown
        button={
          <button
            type="button"
            aria-label="Choose new card type"
            className="h-full px-1.5 flex items-center justify-center hover:bg-black/10 rounded-r-lg cursor-pointer transition-colors"
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
        }
        className="top-full right-0 mt-2 w-36 text-xs"
      >
        <div
          onClick={() => void handleNewAction("NOTE")}
          className="flex items-center gap-2 p-2 hover:bg-bd-surface-hover rounded cursor-pointer"
        >
          <FileText className="w-3.5 h-3.5 text-bd-text-muted" />
          <span>New Note</span>
        </div>
        <div
          onClick={() => void handleNewAction("LINK")}
          className="flex items-center gap-2 p-2 hover:bg-bd-surface-hover rounded cursor-pointer"
        >
          <Link2 className="w-3.5 h-3.5 text-bd-text-muted" />
          <span>New Link</span>
        </div>
      </Dropdown>
    </div>
  );
}
