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
    <div className="mt-auto border border-neutral-700 rounded-lg p-2">
      <Dropdown
        button={
          <button
            title={isCollapsed ? displayName : undefined}
            className={`w-full flex items-center gap-2.5 cursor-pointer text-neutral-300 hover:text-white ${
              isCollapsed ? "justify-center" : ""
            }`}
          >
            <span className="w-6 h-6 rounded-full bg-neutral-700 text-white text-xs font-semibold flex items-center justify-center shrink-0">
              {initial}
            </span>
            {!isCollapsed && (
              <span className="truncate text-sm">{displayName}</span>
            )}
          </button>
        }
        className="bottom-0 left-full ml-2 w-56 text-sm"
      >
        {user?.email && (
          <div className="p-2 text-xs text-neutral-400 border-b border-neutral-800 truncate">
            {user.email}
          </div>
        )}
        <Link
          href="/dashboard/profile"
          className="block p-2 hover:bg-neutral-800 rounded cursor-pointer"
        >
          Profile
        </Link>
        <Link
          href="/dashboard/settings"
          className="block p-2 hover:bg-neutral-800 rounded cursor-pointer"
        >
          Settings
        </Link>
        <div
          onClick={() => logoutAction()}
          className="p-2 hover:bg-neutral-800 rounded cursor-pointer text-red-400"
        >
          Log out
        </div>
      </Dropdown>
    </div>
  );
}
