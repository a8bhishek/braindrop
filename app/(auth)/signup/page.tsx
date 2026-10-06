"use client";

import { useActionState } from "react";
import { signupAction } from "@/actions/auth";
import Link from "next/link";

export default function Signup() {
  const [state, formAction, isPending] = useActionState(signupAction, null);

  return (
    <div className="min-h-screen flex flex-col justify-center items-center">
      <div className="w-full max-w-sm border border-neutral-800 p-4 rounded-2xl  bg-neutral-900">
        <div className="grid gap-2 pb-4 w-3/4">
          <h3 className="text-l font-semibold tracking- text-neutral-900 dark:text-neutral-50">
            Signup to your account
          </h3>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            Enter your email below to signup to your account
          </p>
        </div>

        {state?.error && (
          <div className="mb-4 p-2 text-sm text-red-400 bg-red-950/50 border border-red-800 rounded-xl">
            {state.error}
          </div>
        )}

        <form action={formAction} className="grid gap-4">
          <div className="grid gap-2">
            <label
              htmlFor="email"
              className="text-neutral-900 dark:text-neutral-50"
            >
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              placeholder="m@example.com"
              required
              className="border p-2 rounded-xl"
            ></input>
          </div>
          <div className="grid gap-2">
            <label
              htmlFor="password"
              className="text-neutral-900 dark:text-neutral-50"
            >
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              className="border p-2 rounded-xl"
            ></input>
          </div>

          <div className="grid gap-2">
            <label
              htmlFor="confirmpassword"
              className="text-neutral-900 dark:text-neutral-50"
            >
              Confirm Password
            </label>
            <input
              id="confirmpassword"
              type="password"
              name="confirmPassword"
              required
              className="border p-2 rounded-xl"
            ></input>
          </div>

          <div className="grid gap-2 pt-2">
            <button
              type="submit"
              disabled={isPending}
              className="bg-neutral-200 text-black hover:bg-neutral-300 w-full p-2 rounded-xl"
            >
              {isPending ? "Creating account..." : "Signup"}
            </button>
            <div className="flex justify-center gap-2 pt-2">
              <p className="text-neutral-200"> Already have an account? </p>
              <Link
                href="/login"
                className="underline-offset-4 hover:underline"
              >
                {" "}
                Login
              </Link>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
