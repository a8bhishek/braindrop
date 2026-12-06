"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import AccountMenu from "./AccountMenu";

type SidebarProps = {
  user: {
    email: string;
    name: string | null;
  };
};

const navItems = [
  { label: "All", href: "/dashboard", type: null },
  { label: "Notes", href: "/dashboard?type=NOTE", type: "NOTE" },
  { label: "Links", href: "/dashboard?type=LINK", type: "LINK" },
  { label: "Canvas", href: "/dashboard?type=CANVAS", type: "CANVAS" },
];

export default function Sidebar({ user }: SidebarProps) {
  const [isOpen, setIsOpen] = useState(true);
  const searchParams = useSearchParams();
  const currentType = searchParams.get("type");

  return (
    <div
      className={`flex flex-col h-screen bg-neutral-800 transition-all duration-300 gap-4 ${isOpen ? "w-1/5" : "w-1/12"}`}
    >
      <div className="flex justify-end">
        <button onClick={() => setIsOpen((prev) => !prev)} className="border">
          {isOpen ? "Close" : "Open"}
        </button>
      </div>

      {navItems.map((item) => {
        const isActive = currentType === item.type;
        return (
          <Link
            key={item.label}
            href={item.href}
            className={`p-2 rounded text-sm transition-colors ${
              isActive
                ? "bg-neutral-700 text-white font-medium"
                : "text-neutral-400 hover:bg-neutral-700/50 hover:text-white"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
      <AccountMenu user={user} />
    </div>
  );
}
