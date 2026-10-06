"use client";

import { logoutAction } from "@/actions/auth";
import { useState } from "react";

export default function AccountMenu() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="mt-auto border relative">
      <button onClick={() => setIsOpen((p) => !p)}>abhishek</button>
      {isOpen && (
        <div className="absolute bottom-0 mb-1 ml-2 left-full w-48 rounded-lg bg-neutral-900 border border-neutral-700 p-2 shadow-lg text-white z-50">
          <div className="p-2 hover:bg-neutral-800 rounded cursor-pointer">
            Profile
          </div>
          <div className="p-2 hover:bg-neutral-800 rounded cursor-pointer">
            Settings
          </div>
          <div className="p-2 hover:bg-neutral-800 rounded cursor-pointer text-red-400">
            <button onClick={() => logoutAction()}>Log out</button>
          </div>
        </div>
      )}
    </div>
  );
}
