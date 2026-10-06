"use client";

import { useState } from "react";
import AddCardModal from "./AddCardModal";

export default function Header() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  return (
    <header className="flex justify-end gap-5 p-4">
      <button className="text-sm cursor-pointer">Share</button>
      <button
        onClick={() => setIsModalOpen(true)}
        className="text-sm cursor-pointer"
      >
        + Add
      </button>
      <button className="text-sm cursor-pointer">•••</button>
      <AddCardModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </header>
  );
}
