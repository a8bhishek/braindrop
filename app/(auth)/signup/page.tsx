"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { signupAction } from "@/actions/auth";
import PasswordInput from "@/components/auth/PasswordInput";

export default function Signup() {
  const [state, formAction, isPending] = useActionState(signupAction, null);
  const [email, setEmail] = useState("");

  return (
    <div className="w-full max-w-sm rounded-2xl border border-bd-border bg-bd-surface p-6 shadow-xl">
      <div className="space-y-1.5 pb-5">
        <h1 className="text-xl font-semibold tracking-tight text-bd-text">
          Create your account
        </h1>
        <p className="text-xs text-bd-text-muted leading-relaxed">
          Start capturing notes, smart links, and shared cards.
        </p>
      </div>

      {state?.error && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-400"
        >
          {state.error}
        </div>
      )}

      <form action={formAction} className="space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="email"
            className="block text-xs font-medium text-bd-text"
          >
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            autoFocus
            placeholder="you@example.com"
            required
            className="w-full rounded-xl border border-bd-border bg-bd-editor px-3 py-2 text-sm text-bd-text placeholder:text-bd-text-faint outline-none focus:border-bd-accent transition-colors"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="password"
              className="block text-xs font-medium text-bd-text"
            >
              Password
            </label>
            <span className="text-[11px] text-bd-text-faint">
              Min 6 characters
            </span>
          </div>
          <PasswordInput
            id="password"
            name="password"
            autoComplete="new-password"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="confirmPassword"
            className="block text-xs font-medium text-bd-text"
          >
            Confirm password
          </label>
          <PasswordInput
            id="confirmPassword"
            name="confirmPassword"
            autoComplete="new-password"
          />
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="w-full rounded-xl bg-bd-accent py-2.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50 cursor-pointer transition-opacity"
        >
          {isPending ? "Creating account..." : "Create account"}
        </button>
      </form>

      <p className="mt-5 text-center text-xs text-bd-text-muted">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-medium text-bd-accent hover:underline underline-offset-4"
        >
          Log in
        </Link>
      </p>
    </div>
  );
}
