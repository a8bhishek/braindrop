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
    <div className="relative">
      <div onClick={() => setIsOpen((p) => !p)}>{button}</div>
      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />
          <div
            className={`absolute  z-50 bg-neutral-900 border border-neutral-700 rounded-lg p-1 shadow-xl ${className}`}
            onClick={() => setIsOpen(false)}
          >
            {children}
          </div>
        </>
      )}
    </div>
  );
}
