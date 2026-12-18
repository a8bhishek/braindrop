"use client";

import { useActionState, useEffect, useRef } from "react";
import { changePasswordAction } from "@/actions/user";
import PasswordInput from "@/components/auth/PasswordInput";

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
      className="flex flex-col gap-5 rounded-2xl border border-bd-border bg-bd-surface p-6"
    >
      <div>
        <h2 className="text-sm font-medium text-bd-text">Change Password</h2>
        <p className="text-xs text-bd-text-muted mt-1">
          Verify your current password before setting a new one.
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="currentPassword" className="text-xs text-bd-text-muted">
          Current Password
        </label>
        <PasswordInput
          id="currentPassword"
          name="currentPassword"
          autoComplete="current-password"
          minLength={1}
          className="rounded-lg"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="newPassword" className="text-xs text-bd-text-muted">
            New Password
          </label>
          <span className="text-[11px] text-bd-text-faint">
            Min 6 characters
          </span>
        </div>
        <PasswordInput
          id="newPassword"
          name="newPassword"
          autoComplete="new-password"
          minLength={6}
          className="rounded-lg"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="confirmPassword" className="text-xs text-bd-text-muted">
          Confirm New Password
        </label>
        <PasswordInput
          id="confirmPassword"
          name="confirmPassword"
          autoComplete="new-password"
          minLength={6}
          className="rounded-lg"
        />
      </div>

      {state?.error && <p className="text-xs text-red-400">{state.error}</p>}
      {state?.success && (
        <p className="text-xs text-emerald-500">Password updated!</p>
      )}

      <div className="flex justify-end pt-2 border-t border-bd-border">
        <button
          type="submit"
          disabled={isPending}
          className="px-4 py-2 rounded-lg text-sm font-medium bg-bd-accent text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
        >
          {isPending ? "Updating..." : "Update password"}
        </button>
      </div>
    </form>
  );
}
