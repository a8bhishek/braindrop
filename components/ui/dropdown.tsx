"use client";

interface DropdownProps {
  button: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

import { useState } from "react";

export default function Dropdown({
  button,
  children,
  className = "",
}: DropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="relative flex">
      <div
        className="flex flex-1 items-stretch"
        onClick={() => setIsOpen((p) => !p)}
      >
        {button}
      </div>
      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />
          <div
            className={`absolute z-50 bg-bd-surface border border-bd-border text-bd-text rounded-lg p-1 shadow-xl ${className}`}
            onClick={() => setIsOpen(false)}
          >
            {children}
          </div>
        </>
      )}
    </div>
  );
}
