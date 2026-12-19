"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import BrandIcon from "@/components/BrandIcon";
import ThemeToggleButton from "@/components/ThemeToggleButton";
import AccountMenu from "./AccountMenu";
import {
  ChevronDown,
  ChevronRight,
  LayoutGrid,
  FileText,
  Link2,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from "lucide-react";
import AskBrainButton from "./AskBrainButton";

const INITIAL_TAG_LIMIT = 6;

type SidebarTag = {
  id: string;
  name: string;
  _count: { cards: number };
};

export type SidebarStats = {
  all: number;
  note: number;
  link: number;
  inbox: number;
  drafts: number;
  shared: number;
  failed: number;
};

type SidebarProps = {
  user: {
    email: string;
    name: string | null;
  };
  tags: SidebarTag[];
  stats: SidebarStats;
};

export default function Sidebar({ user, tags, stats }: SidebarProps) {
  const [isOpen, setIsOpen] = useState(true);
  const [isStatusOpen, setIsStatusOpen] = useState(true);
  const [isTagsOpen, setIsTagsOpen] = useState(true);
  const [showAllTags, setShowAllTags] = useState(false);
  const [tagFilter, setTagFilter] = useState("");
  const searchParams = useSearchParams();
  const currentType = searchParams.get("type");
  const currentTag = searchParams.get("tag");
  const currentStatus = searchParams.get("status");

  const navItems = [
    {
      label: "All Cards",
      href: "/dashboard",
      type: null,
      count: stats.all,
      icon: LayoutGrid,
    },
    {
      label: "Notes",
      href: "/dashboard?type=NOTE",
      type: "NOTE",
      count: stats.note,
      icon: FileText,
    },
    {
      label: "Links",
      href: "/dashboard?type=LINK",
      type: "LINK",
      count: stats.link,
      icon: Link2,
    },
  ];

  const statusItems = [
    {
      label: "Inbox",
      status: "inbox",
      href: "/dashboard?status=inbox",
      count: stats.inbox,
      dotClass: "bg-sky-400",
    },
    {
      label: "Drafts",
      status: "drafts",
      href: "/dashboard?status=drafts",
      count: stats.drafts,
      dotClass: "bg-yellow-400",
    },
    {
      label: "Shared",
      status: "shared",
      href: "/dashboard?status=shared",
      count: stats.shared,
      dotClass: "bg-emerald-400",
    },
    {
      label: "Needs Attention",
      status: "failed",
      href: "/dashboard?status=failed",
      count: stats.failed,
      dotClass: "bg-red-400",
    },
  ];

  return (
    <aside
      className={`relative z-40 flex flex-col h-screen bg-bd-sidebar border-r border-bd-border transition-all duration-200 gap-4 shrink-0 p-3 ${
        isOpen ? "w-56" : "w-16"
      }`}
    >
      <div
        className={`flex items-center ${isOpen ? "justify-between" : "justify-center"}`}
      >
        {isOpen ? (
          <>
            <Link href="/dashboard" className="flex items-center gap-2">
              <BrandIcon className="w-5 h-5 text-bd-accent shrink-0" />
              <span className="font-semibold tracking-tight text-bd-text">
                BrainDrop
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
              className="p-1.5 rounded-lg text-bd-text-muted hover:text-bd-text hover:bg-bd-surface-hover cursor-pointer transition-colors"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            title="Expand sidebar"
            aria-label="Expand sidebar"
            className="group p-1.5 rounded-lg hover:bg-bd-surface-hover cursor-pointer transition-colors"
          >
            <BrandIcon className="w-5 h-5 text-bd-accent shrink-0 group-hover:hidden" />
            <PanelLeftOpen className="w-5 h-5 hidden group-hover:block text-bd-text" />
          </button>
        )}
      </div>

      <div
        className={`flex-1 min-w-0 overflow-y-auto overflow-x-hidden flex flex-col gap-4 ${
          isOpen ? "[scrollbar-gutter:stable]" : ""
        }`}
      >
        <AskBrainButton variant="sidebar" collapsed={!isOpen} />

        <div>
          {isOpen && (
            <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-bd-text-faint">
              Library
            </p>
          )}
          <nav className="flex flex-col gap-0.5">
            {navItems.map((item) => {
              const isActive =
                item.type === null
                  ? !currentType && !currentTag && !currentStatus
                  : currentType === item.type;

              const Icon = item.icon;
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  title={!isOpen ? item.label : undefined}
                  className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-sm transition-colors ${
                    !isOpen ? "justify-center" : ""
                  } ${
                    isActive
                      ? "bg-bd-surface-hover text-bd-text font-medium"
                      : "text-bd-text-muted hover:bg-bd-surface-hover/60 hover:text-bd-text"
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    {isOpen && <span className="truncate">{item.label}</span>}
                  </span>
                  {isOpen && (
                    <span className="text-xs text-bd-text-faint tabular-nums">
                      {item.count}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {isOpen && (
          <div className="pt-2 border-t border-bd-border">
            <button
              type="button"
              onClick={() => setIsStatusOpen((prev) => !prev)}
              className="w-full flex items-center justify-between px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-bd-text-faint hover:text-bd-text-muted cursor-pointer transition-colors"
            >
              <span>Status</span>
              {isStatusOpen ? (
                <ChevronDown className="w-3 h-3" />
              ) : (
                <ChevronRight className="w-3 h-3" />
              )}
            </button>

            {isStatusOpen && (
              <div className="flex flex-col gap-0.5">
                {statusItems.map((item) => {
                  const isActive = currentStatus === item.status;
                  return (
                    <Link
                      key={item.status}
                      href={isActive ? "/dashboard" : item.href}
                      className={`flex items-center justify-between px-2 py-1.5 rounded-lg text-sm transition-colors ${
                        isActive
                          ? "bg-bd-surface-hover text-bd-text font-medium"
                          : "text-bd-text-muted hover:bg-bd-surface-hover/60 hover:text-bd-text"
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${item.dotClass}`}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      <span className="text-xs text-bd-text-faint tabular-nums">
                        {item.count}
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {isOpen &&
          tags.length > 0 &&
          (() => {
            const normalizedFilter = tagFilter.trim().toLowerCase();
            const filteredTags = normalizedFilter
              ? tags.filter((tag) =>
                  tag.name.toLowerCase().includes(normalizedFilter),
                )
              : tags;

            const shouldTruncate =
              !normalizedFilter &&
              !showAllTags &&
              filteredTags.length > INITIAL_TAG_LIMIT;

            let visibleTags = shouldTruncate
              ? filteredTags.slice(0, INITIAL_TAG_LIMIT)
              : filteredTags;

            if (
              shouldTruncate &&
              currentTag &&
              !visibleTags.some((tag) => tag.name === currentTag)
            ) {
              const activeTagItem = filteredTags.find(
                (tag) => tag.name === currentTag,
              );
              if (activeTagItem) {
                visibleTags = [
                  activeTagItem,
                  ...visibleTags.slice(0, INITIAL_TAG_LIMIT - 1),
                ];
              }
            }

            const remainingCount = filteredTags.length - visibleTags.length;

            return (
              <div className="pt-2 border-t border-bd-border">
                <button
                  type="button"
                  onClick={() => setIsTagsOpen((prev) => !prev)}
                  className="w-full flex items-center justify-between px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-bd-text-faint hover:text-bd-text-muted cursor-pointer transition-colors"
                >
                  <span>Tags ({tags.length})</span>
                  {isTagsOpen ? (
                    <ChevronDown className="w-3 h-3" />
                  ) : (
                    <ChevronRight className="w-3 h-3" />
                  )}
                </button>

                {isTagsOpen && (
                  <div className="flex flex-col gap-1">
                    {tags.length > INITIAL_TAG_LIMIT && (
                      <div className="relative px-1 pb-1">
                        <input
                          type="text"
                          value={tagFilter}
                          onChange={(e) => setTagFilter(e.target.value)}
                          placeholder="Filter tags..."
                          aria-label="Filter tags"
                          className="w-full rounded-md border border-bd-border bg-bd-editor/70 pl-2.5 pr-6 py-1 text-xs text-bd-text placeholder:text-bd-text-faint outline-none focus:border-bd-accent transition-colors"
                        />
                        {tagFilter && (
                          <button
                            type="button"
                            onClick={() => setTagFilter("")}
                            aria-label="Clear tag filter"
                            className="absolute right-2.5 top-1.5 text-bd-text-muted hover:text-bd-text cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    )}

                    {visibleTags.length === 0 ? (
                      <p className="px-2 py-1 text-xs text-bd-text-faint">
                        No matching tags
                      </p>
                    ) : (
                      <div className="flex flex-col gap-0.5">
                        {visibleTags.map((tag) => {
                          const isActive = currentTag === tag.name;
                          return (
                            <Link
                              key={tag.id}
                              href={
                                isActive
                                  ? "/dashboard"
                                  : `/dashboard?tag=${encodeURIComponent(tag.name)}`
                              }
                              className={`flex items-center justify-between px-2 py-1 rounded-md text-xs transition-colors ${
                                isActive
                                  ? "bg-bd-surface-hover text-bd-text font-medium"
                                  : "text-bd-text-muted hover:bg-bd-surface-hover/60 hover:text-bd-text"
                              }`}
                            >
                              <span className="truncate">#{tag.name}</span>
                              <span className="text-[11px] text-bd-text-faint tabular-nums">
                                {tag._count.cards}
                              </span>
                            </Link>
                          );
                        })}
                      </div>
                    )}

                    {!normalizedFilter &&
                      filteredTags.length > INITIAL_TAG_LIMIT && (
                        <button
                          type="button"
                          onClick={() => setShowAllTags((prev) => !prev)}
                          className="px-2 py-1 text-left text-[11px] text-bd-text-faint hover:text-bd-text cursor-pointer transition-colors"
                        >
                          {showAllTags
                            ? "Show top 6"
                            : `Show ${remainingCount} more...`}
                        </button>
                      )}
                  </div>
                )}
              </div>
            );
          })()}
      </div>

      <div
        className={`mt-auto flex gap-1.5 ${
          isOpen ? "items-center" : "flex-col items-center"
        }`}
      >
        <div className={isOpen ? "flex-1 min-w-0" : "w-full"}>
          <AccountMenu user={user} isCollapsed={!isOpen} />
        </div>
        <ThemeToggleButton
          className={`shrink-0 bg-bd-surface/40 ${
            isOpen ? "h-[42px] w-[42px]" : "w-full py-2"
          }`}
          iconClassName="w-4 h-4"
        />
      </div>
    </aside>
  );
}
