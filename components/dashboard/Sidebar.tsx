"use client";

import { useState } from "react";
import AccountMenu from "./AccountMenu";

type SidebarProps = {
  user: {
    email: string;
    name: string | null;
  };
};

export default function Sidebar({ user }: SidebarProps) {
  const [isOpen, setIsOpen] = useState(true);
  return (
    <div
      className={`flex flex-col h-screen bg-neutral-800 transition-all duration-300 gap-4 ${isOpen ? "w-1/5" : "w-1/12"}`}
    >
      <div className="flex justify-end">
        <button onClick={() => setIsOpen((prev) => !prev)} className="border">
          {isOpen ? "Close" : "Open"}
        </button>
      </div>
      <div className="border">Notes</div>
      <div className="border">Links</div>
      <div className="border">Canvas</div>
      <div className="border">More</div>
      <AccountMenu user={user} />
    </div>
  );
}
