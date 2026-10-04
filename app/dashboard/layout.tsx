"use client";

import { useState } from "react";
import { logoutAction } from "../actions/auth";

export default function Sidebar({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(true);
  const [accountPopup, setAccountPopup] = useState(false);
  const [addCard, setAddCard] = useState(false);

  return (
    <div className="flex min-h-screen">
      <div
        className={`flex flex-col bg-neutral-800 tracking-all duration-300 gap-4 ${isOpen ? "w-1/5" : "w-1/12"}`}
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
        <div className="mt-auto border relative">
          <button onClick={() => setAccountPopup((p) => !p)}>abhishek</button>
          {accountPopup && (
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
      </div>
      <div className="flex flex-1 flex-col min-h-screen">
        <header className="flex justify-end gap-5 p-4">
          <button className="text-sm cursor-pointer">Share</button>
          <button
            onClick={() => setAddCard((p) => !p)}
            className="text-sm cursor-pointer"
          >
            + Add
          </button>
          {addCard && (
            <div className="flex fixed inset-0 bg-black/60 z-50 items-center justify-center p-4">
              <div className="flex flex-col gap-4 bg-neutral-900 border border-neutral-700 p-6 rounded-xl w-full max-w-sm">
                <div className="flex justify-between ">
                  <h3>Add New Card</h3>
                  <button
                    onClick={() => setAddCard((p) => !p)}
                    className="cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
                <div className="flex flex-col gap-4">
                  <label>title</label>
                  <input type="text" className="border"></input>
                  <label>link</label>
                  <input type="text" className="border"></input>
                  <button
                    onClick={() => setAddCard((p) => !p)}
                    className="mt-2 p-2 rounded-md hover:bg-neutral-300 bg-neutral-200 text-black"
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>
          )}
          <button className="text-sm cursor-pointer">•••</button>
        </header>
        <div className="flex-1 p-6">{children}</div>
      </div>
    </div>
  );
}
