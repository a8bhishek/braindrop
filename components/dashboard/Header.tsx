"use client";

import { useState } from "react";
import AddCardModal, { CardType } from "./AddCardModal";
import Dropdown from "../ui/dropdown";

export default function Header() {
  const [selectedType, setSelectedType] = useState<CardType | null>(null);

  return (
    <header className="flex justify-end gap-5 p-4">
      <button className="text-sm cursor-pointer">Share</button>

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

      <button className="text-sm cursor-pointer">•••</button>
      {selectedType && (
        <AddCardModal
          onClose={() => setSelectedType(null)}
          type={selectedType}
        />
      )}
    </header>
  );
}
