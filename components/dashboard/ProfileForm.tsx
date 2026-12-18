"use client";

import { useActionState } from "react";
import { updateProfileAction } from "@/actions/user";

type ProfileFormProps = {
  user: {
    email: string;
    name: string | null;
  };
};

export default function ProfileForm({ user }: ProfileFormProps) {
  const [state, formAction, isPending] = useActionState(
    updateProfileAction,
    null,
  );

  return (
    <form
      action={formAction}
      className="flex flex-col gap-5 rounded-2xl border border-bd-border bg-bd-surface p-6"
    >
      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="text-xs text-bd-text-muted">
          Email
        </label>
        <input
          id="email"
          type="email"
          value={user.email}
          disabled
          className="rounded-lg border border-bd-border bg-bd-editor px-3 py-2 text-sm text-bd-text-faint cursor-not-allowed"
        />
        <p className="text-[11px] text-bd-text-faint">
          Your login email cannot be changed here.
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="name" className="text-xs text-bd-text-muted">
          Display Name
        </label>
        <input
          id="name"
          name="name"
          type="text"
          defaultValue={user.name ?? ""}
          placeholder="Your name (shown on shared cards)"
          maxLength={50}
          className="rounded-lg border border-bd-border bg-bd-editor px-3 py-2 text-sm text-bd-text outline-none focus:border-bd-accent"
        />
      </div>

      {state?.error && <p className="text-xs text-red-400">{state.error}</p>}
      {state?.success && (
        <p className="text-xs text-emerald-500">Profile updated!</p>
      )}

      <div className="flex justify-end pt-2 border-t border-bd-border">
        <button
          type="submit"
          disabled={isPending}
          className="px-4 py-2 rounded-lg text-sm font-medium bg-bd-accent text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
        >
          {isPending ? "Saving..." : "Save changes"}
        </button>
      </div>
    </form>
  );
}
