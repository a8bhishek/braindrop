"use client";

import { CardType } from "./AddCardModal";

interface DropdownMenuProps {
  onSelect: (type: CardType) => void;
}

export default function DropdownMenu({ onSelect }: DropdownMenuProps) {
  return (
    <div className="absolute top-full mt-4 right-0 w-40 rounded-lg bg-neutral-900 border border-neutral-700 p-2 shadow-lg text-white z-50">
      <div
        onClick={() => onSelect("NOTE")}
        className="p-2 hover:bg-neutral-800 rounded cursor-pointer"
      >
        Note
      </div>
      <div
        onClick={() => onSelect("LINK")}
        className="p-2 hover:bg-neutral-800 rounded cursor-pointer"
      >
        Link
      </div>
      <div
        onClick={() => onSelect("CANVAS")}
        className="p-2 hover:bg-neutral-800 rounded cursor-pointer"
      >
        Canvas
      </div>
    </div>
  );
}
