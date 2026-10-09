"use client";

import { useState } from "react";
import DropdownMenu from "./DropdownMenu";
import AddCardModal, { CardType } from "./AddCardModal";

export default function Header() {
  const [selectedType, setSelectedType] = useState<CardType | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  function handleSelectType(type: CardType) {
    setIsMenuOpen(false);
    setSelectedType(type);
  }

  return (
    <header className="flex justify-end gap-5 p-4">
      <button className="text-sm cursor-pointer">Share</button>
      <div className="relative">
        <button
          onClick={() => setIsMenuOpen((p) => !p)}
          className="text-sm cursor-pointer"
        >
          + Add
        </button>
        {isMenuOpen && <DropdownMenu onSelect={handleSelectType} />}
      </div>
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
