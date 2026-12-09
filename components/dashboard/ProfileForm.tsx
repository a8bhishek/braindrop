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
      className="flex flex-col gap-5 rounded-2xl border border-neutral-800 bg-neutral-900 p-6"
    >
      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="text-xs text-neutral-400">
          Email
        </label>
        <input
          id="email"
          type="email"
          value={user.email}
          disabled
          className="rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-2 text-sm text-neutral-500 cursor-not-allowed"
        />
        <p className="text-[11px] text-neutral-500">
          Your login email cannot be changed here.
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="name" className="text-xs text-neutral-400">
          Display Name
        </label>
        <input
          id="name"
          name="name"
          type="text"
          defaultValue={user.name ?? ""}
          placeholder="Your name (shown on shared cards)"
          maxLength={50}
          className="rounded-lg border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm text-white outline-none focus:border-neutral-500"
        />
      </div>

      {state?.error && <p className="text-xs text-red-400">{state.error}</p>}
      {state?.success && (
        <p className="text-xs text-emerald-400">Profile updated!</p>
      )}

      <div className="flex justify-end pt-2 border-t border-neutral-800">
        <button
          type="submit"
          disabled={isPending}
          className="px-4 py-2 rounded-lg text-sm font-medium bg-white text-black hover:bg-neutral-200 disabled:opacity-50 cursor-pointer"
        >
          {isPending ? "Saving..." : "Save changes"}
        </button>
      </div>
    </form>
  );
}
