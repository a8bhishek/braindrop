"use client";

import { changePasswordAction } from "@/actions/user";
import { useActionState, useEffect, useRef } from "react";

export default function PasswordForm() {
  const [state, formAction, isPending] = useActionState(
    changePasswordAction,
    null,
  );

  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.success) {
      formRef.current?.reset();
    }
  }, [state]);

  return (
    <form
      ref={formRef}
      action={formAction}
      className="flex flex-col gap-5 rounded-2xl border border-neutral-800 bg-neutral-900 p-6"
    >
      <div>
        <h2 className="text-sm font-medium text-white">Change Password</h2>
        <p className="text-xs text-neutral-400 mt-1">
          Verify your current password before setting a new one.
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="currentPassword" className="text-xs text-neutral-400">
          Current Password
        </label>
        <input
          id="currentPassword"
          name="currentPassword"
          type="password"
          required
          className="rounded-lg border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm text-white outline-none focus:border-neutral-500"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="newPassword" className="text-xs text-neutral-400">
          New Password
        </label>
        <input
          id="newPassword"
          name="newPassword"
          type="password"
          required
          className="rounded-lg border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm text-white outline-none focus:border-neutral-500"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="confirmPassword" className="text-xs text-neutral-400">
          Confirm New Password
        </label>
        <input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          required
          className="rounded-lg border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm text-white outline-none focus:border-neutral-500"
        />
      </div>

      {state?.error && <p className="text-xs text-red-400">{state.error}</p>}
      {state?.success && (
        <p className="text-xs text-emerald-400">Password updated!</p>
      )}

      <div className="flex justify-end pt-2 border-t border-neutral-800">
        <button
          type="submit"
          disabled={isPending}
          className="px-4 py-2 rounded-lg text-sm font-medium bg-white text-black hover:bg-neutral-200 disabled:opacity-50 cursor-pointer"
        >
          {isPending ? "Updating..." : "Update password"}
        </button>
      </div>
    </form>
  );
}
