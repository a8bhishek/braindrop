"use client";

import { useEffect, useRef, useState } from "react";
import {
  deleteCardAction,
  shareCardAction,
  unshareCardAction,
  updateCardAction,
} from "@/actions/card";
import Dropdown from "../ui/dropdown";
import CardDetailModal, { CardData } from "./CardDetailModal";

export function CardItem({ card }: { card: CardData }) {
  const [newTitle, setNewTitle] = useState(card.title);
  const [isEditing, setIsEditing] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const copiedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
    };
  }, []);

  async function handleSave() {
    if (newTitle.trim() === "" || newTitle === card.title) {
      setNewTitle(card.title);
      setIsEditing(false);
      return;
    }
    setIsEditing(false);
    await updateCardAction(card.id, { title: newTitle });
  }

  async function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      handleSave();
    } else if (e.key === "Escape") {
      setNewTitle(card.title);
      setIsEditing(false);
    }
  }

  async function handleShare() {
    if (isSharing) return;
    setIsSharing(true);

    try {
      const result = await shareCardAction(card.id);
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
    setIsSharing(true);

    try {
      await unshareCardAction(card.id);
      setCopied(false);
    } finally {
      setIsSharing(false);
    }
  }

  return (
    <>
      <div
        onClick={() => !isEditing && setIsDetailOpen(true)}
        className="flex flex-col justify-between aspect-square border border-neutral-500 rounded-xl p-4 bg-neutral-900 hover:border-neutral-400 transition-color cursor-pointer"
      >
        <div>
          <div className="flex justify-between items-start gap-2">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-full bg-neutral-800 text-neutral-400 border border-neutral-700">
                {card.type}
              </span>
              {card.shareToken && (
                <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                  Shared
                </span>
              )}
            </div>

            <div onClick={(e) => e.stopPropagation()}>
              <Dropdown
                button={
                  <button className="cursor-pointer text-neutral-400 hover:text-white">
                    •••
                  </button>
                }
                className="right-0 mt-2 w-32 text-sm"
              >
                <div
                  onClick={() => {
                    setNewTitle(card.title);
                    setIsEditing(true);
                  }}
                  className="p-2 hover:bg-neutral-800 rounded cursor-pointer"
                >
                  Edit
                </div>

                <div
                  onClick={handleShare}
                  className="p-2 hover:bg-neutral-800 rounded cursor-pointer"
                >
                  {card.shareToken ? "Copy share link" : "Share"}
                </div>
                {card.shareToken && (
                  <div
                    onClick={handleUnshare}
                    className="p-2 hover:bg-neutral-800 rounded cursor-pointer text-amber-400"
                  >
                    Stop sharing
                  </div>
                )}

                <div
                  onClick={() => deleteCardAction(card.id)}
                  className="p-2 hover:bg-neutral-800 rounded cursor-pointer text-red-400"
                >
                  Delete
                </div>
              </Dropdown>
            </div>
          </div>
          {isEditing ? (
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              onKeyDown={handleKeyDown}
              onBlur={handleSave}
              onClick={(e) => e.stopPropagation()}
              autoFocus
              className="bg-neutral-800 border border-neutral-600 rounded px-2 py-1 text-sm text-white w-full outline-none focus:border-neutral-400"
            />
          ) : (
            <h3 className="font-semibold text-base mt-2 truncate text-white">
              {card.title}
            </h3>
          )}
          {card.type === "NOTE" && card.content && (
            <p className="text-sm text-neutral-400 mt-2 line-clamp-4 whitespace-pre-wrap">
              {card.content}
            </p>
          )}
          {card.type === "LINK" && card.link && (
            <a
              href={card.link}
              onClick={(e) => e.stopPropagation()}
              target="_blank"
              rel="noreferrer"
              className="text-xs text-blue-400 hover:underline mt-2 block truncate"
            >
              {card.link}
            </a>
          )}
        </div>
        <div className="flex items-center justify-between text-[10px] text-neutral-500 pt-2 border-t border-neutral-800">
          <span>{new Date(card.createdAt).toLocaleDateString()}</span>
          {copied && <span className="text-emerald-400">Link copied!</span>}
        </div>
      </div>
      {isDetailOpen && (
        <CardDetailModal card={card} onClose={() => setIsDetailOpen(false)} />
      )}
    </>
  );
}
