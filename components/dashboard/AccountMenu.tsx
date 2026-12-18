"use client";

import { logoutAction } from "@/actions/auth";
import Link from "next/link";
import Dropdown from "../ui/dropdown";

type AccountMenuProps = {
  user: {
    email: string;
    name: string | null;
  };
  isCollapsed?: boolean;
};

export default function AccountMenu({
  user,
  isCollapsed = false,
}: AccountMenuProps) {
  const displayName = user.name || user.email.split("@")[0];
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <div className="border border-bd-border rounded-lg p-2 bg-bd-surface/40">
      <Dropdown
        button={
          <button
            type="button"
            title={isCollapsed ? displayName : undefined}
            className={`w-full flex items-center gap-2.5 cursor-pointer text-bd-text-muted hover:text-bd-text ${
              isCollapsed ? "justify-center" : ""
            }`}
          >
            <span className="w-6 h-6 rounded-full bg-bd-accent text-white text-xs font-semibold flex items-center justify-center shrink-0">
              {initial}
            </span>
            {!isCollapsed && (
              <span className="truncate text-sm text-bd-text">
                {displayName}
              </span>
            )}
          </button>
        }
        className={`text-sm ${
          isCollapsed
            ? "bottom-0 left-full ml-4 w-56"
            : "bottom-full left-0 mb-2 w-50"
        }`}
      >
        {user?.email && (
          <div className="p-2 text-xs text-bd-text-muted border-b border-bd-border truncate">
            {user.email}
          </div>
        )}
        <Link
          href="/dashboard/profile"
          className="block p-2 hover:bg-bd-surface-hover rounded cursor-pointer"
        >
          Profile
        </Link>
        <Link
          href="/dashboard/settings"
          className="block p-2 hover:bg-bd-surface-hover rounded cursor-pointer"
        >
          Settings
        </Link>
        <div
          onClick={() => logoutAction()}
          className="p-2 hover:bg-bd-surface-hover rounded cursor-pointer text-red-400"
        >
          Log out
        </div>
      </Dropdown>
    </div>
  );
}
