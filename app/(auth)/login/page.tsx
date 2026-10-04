"use client";
import { loginAction } from "@/app/actions/auth";
import Link from "next/link";
import { useActionState } from "react";

export default function Login() {
  const [state, formAction, isPending] = useActionState(loginAction, null);
  return (
    <div className="min-h-screen flex flex-col justify-center items-center">
      <div className="w-full max-w-sm border border-neutral-800 p-4 rounded-2xl  bg-neutral-900">
        <div className="grid gap-2 pb-4">
          <div className="flex items-center justify-between">
            <h3 className="text-l font-semibold tracking-tight text-neutral-900 dark:text-neutral-50">
              Login to your account
            </h3>
            <Link
              href="/signup"
              className="ml-auto inline-block text-sm underline-offset-4 hover:underline"
            >
              Sign Up
            </Link>
          </div>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 w-3/4">
            Enter your email below to login to your account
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
            <div className="flex items-center">
              <label
                htmlFor="password"
                className="text-neutral-900 dark:text-neutral-50"
              >
                Password
              </label>
              <a
                href="#"
                className="ml-auto inline-block text-sm underline-offset-4 hover:underline"
              >
                Forgot your password?
              </a>
            </div>
            <input
              id="password"
              name="password"
              type="password"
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
              {isPending ? "Logging in..." : "Login"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
