"use client";

import { CardType } from "./AddCardModal";

type Card = {
  id: string;
  type: CardType;
  title: string;
  content: string | null;
  link: string | null;
  createdAt: Date;
};

import { deleteCardAction, updateCardAction } from "@/actions/card";
import Dropdown from "../ui/dropdown";
import { useState } from "react";

export function CardItem({ card }: { card: Card }) {
  const [newTitle, setNewTitle] = useState(card.title);
  const [isEditing, setIsEditing] = useState(false);

  async function handleSave() {
    if (newTitle.trim() === "" || newTitle === card.title) {
      setNewTitle(card.title);
      setIsEditing(false);
      return;
    }
    setIsEditing(false);
    await updateCardAction(card.id, newTitle);
  }

  async function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      handleSave();
    } else if (e.key === "Escape") {
      setNewTitle(card.title);
      setIsEditing(false);
    }
  }

  return (
    <div className="flex flex-col justify-between aspect-square border border-neutral-500 rounded-xl p-4 bg-neutral-900 hover:border-neutral-400 transition-color">
      <div>
        <div className="flex justify-between items-start">
          <span className="text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-full bg-neutral-800 text-neutral-400 border border-neutral-700">
            {card.type}
          </span>

          <Dropdown
            button={
              <button className="cursor-pointer text-neutral-400 hover:text-white">
                •••
              </button>
            }
            className="right-0 mt-2 w-32 text-sm"
          >
            <div
              onClick={() => setIsEditing(true)}
              className="p-2 hover:bg-neutral-800 rounded cursor-pointer"
            >
              Edit
            </div>
            <div
              onClick={() => deleteCardAction(card.id)}
              className="p-2 hover:bg-neutral-800 rounded cursor-pointer text-red-400"
            >
              Delete
            </div>
          </Dropdown>
        </div>
        {isEditing ? (
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={handleSave}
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
            target="_blank"
            rel="noreferrer"
            className="text-xs text-blue-400 hover:underline mt-2 block truncate"
          >
            {card.link}
          </a>
        )}
      </div>
      <div className="text-[10px] text-neutral-500 pt-2 border-t border-neutral-800">
        {new Date(card.createdAt).toLocaleDateString()}
      </div>
    </div>
  );
}
