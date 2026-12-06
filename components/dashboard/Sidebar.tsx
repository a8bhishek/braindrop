"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import AccountMenu from "./AccountMenu";
import Image from "next/image";
import {
  LayoutGrid,
  FileText,
  Link2,
  LayoutFreeform,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";

type SidebarProps = {
  user: {
    email: string;
    name: string | null;
  };
};

const navItems = [
  { label: "All", href: "/dashboard", type: null, icon: LayoutGrid },
  {
    label: "Notes",
    href: "/dashboard?type=NOTE",
    type: "NOTE",
    icon: FileText,
  },
  { label: "Links", href: "/dashboard?type=LINK", type: "LINK", icon: Link2 },
  {
    label: "Canvas",
    href: "/dashboard?type=CANVAS",
    type: "CANVAS",
    icon: LayoutFreeform,
  },
];

export default function Sidebar({ user }: SidebarProps) {
  const [isOpen, setIsOpen] = useState(true);
  const searchParams = useSearchParams();
  const currentType = searchParams.get("type");

  return (
    <aside
      className={`flex flex-col h-screen bg-neutral-900 transition-all duration-300 gap-4 shrink-0 p-3 ${isOpen ? "w-60" : "w-16"}`}
    >
      <div
        className={`flex items-center ${isOpen ? "justify-between" : "justify-center"}`}
      >
        {isOpen ? (
          <>
            <Link href="/dashboard" className="flex items-center gap-2">
              <Image
                src="/braindrop.svg"
                alt="BrainDrop"
                width={24}
                height={24}
                className="shrink-0"
              />
              <span className=" text-white tracking-tight">BrainDrop</span>
            </Link>

            <button
              onClick={() => setIsOpen((prev) => !prev)}
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
              className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 cursor-pointer transition-colors"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          </>
        ) : (
          <button
            onClick={() => setIsOpen((prev) => !prev)}
            title="Expand sidebar"
            aria-label="Expand sidebar"
            className="group p-1.5 rounded-lg hover:bg-neutral-800 cursor-pointer transition-colors"
          >
            <Image
              src="/braindrop.svg"
              alt="BrainDrop"
              width={24}
              height={24}
              className="shrink-0 group-hover:hidden"
            />
            <PanelLeftOpen className="w-6 h-6 hidden group-hover:block text-neutral-300" />
          </button>
        )}
      </div>

      <nav className="flex flex-col gap-1">
        {navItems.map((item) => {
          const isActive = currentType === item.type;
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              href={item.href}
              title={!isOpen ? item.label : undefined}
              className={`flex items-center gap-3 p-2 rounded-lg text-sm transition-colors ${
                !isOpen ? "justify-center" : ""
              } ${
                isActive
                  ? "bg-neutral-800 text-white font-medium"
                  : "text-neutral-400 hover:bg-neutral-800/50 hover:text-white"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {isOpen && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>
      <AccountMenu user={user} isCollapsed={!isOpen} />
    </aside>
  );
}
