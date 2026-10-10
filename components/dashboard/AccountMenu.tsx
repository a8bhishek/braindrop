"use client";

import { logoutAction } from "@/actions/auth";
import Dropdown from "../ui/dropdown";

type AccountMenuProps = {
  user: {
    email: string;
    name: string | null;
  };
};

export default function AccountMenu({ user }: AccountMenuProps) {
  const displayName = user.name || user.email.split("@")[0];

  return (
    <div className="mt-auto border border-neutral-700 rounded-lg p-">
      <Dropdown
        button={
          <button className="w-full text-left truncate cursor-pointer hover:text-white">
            {displayName}
          </button>
        }
        className="bottom-0 left-full ml-2 w-56 text-sm"
      >
        {user?.email && (
          <div className="p-2 text-xs text-neutral-400 border-b border-neutral-800 truncate">
            {user.email}
          </div>
        )}
        <div className="p-2 hover:bg-neutral-800 rounded cursor-pointer">
          Profile
        </div>
        <div className="p-2 hover:bg-neutral-800 rounded cursor-pointer">
          Settings
        </div>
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
