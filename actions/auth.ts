"use server";

import {
  createSession,
  deleteSession,
  hashPassword,
  setSessionCookie,
  verifyPassword,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { authSchema, signupSchema } from "@/lib/validations/auth.schema";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { checkRateLimit } from "@/lib/rate-limit";

export type AuthState = {
  error?: string;
} | null;

async function getClientIp(): Promise<string> {
  const h = await headers();
  const vercelIp = h.get("x-vercel-forwarded-for");
  if (vercelIp) return vercelIp.split(",")[0].trim();
  const realIp = h.get("x-real-ip");
  if (realIp) return realIp.trim();
  const forwarded = h.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return "unknown";
}

export async function signupAction(
  _prevState: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const ip = await getClientIp();
  const rate = checkRateLimit(`signup:${ip}`, 5, 60_000);
  if (!rate.allowed) {
    return {
      error: `Too many signup attempts. Try again in ${rate.retryAfterSec}s.`,
    };
  }
  const validation = signupSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!validation.success) {
    return {
      error: validation.error.issues[0]?.message || "Invalid input",
    };
  }

  const { email, password } = validation.data;

  try {
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return { error: "An account with this email already exists." };
    }

    const hashedPassword = await hashPassword(password);

    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
      },
    });

    const session = await createSession(user.id);
    await setSessionCookie(session.token, session.expiresAt);
  } catch (err) {
    console.error("Signup error:", err);
    return { error: "Something went wrong. Please try again." };
  }

  redirect("/dashboard");
}

export async function loginAction(
  _prevState: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const ip = await getClientIp();
  const rate = checkRateLimit(`login:${ip}`, 10, 60_000);
  if (!rate.allowed) {
    return {
      error: `Too many login attempts. Try again in ${rate.retryAfterSec}s.`,
    };
  }
  const validation = authSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!validation.success) {
    return {
      error: validation.error.issues[0]?.message || "Invalid input",
    };
  }

  const { email, password } = validation.data;

  try {
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user || !user.password) {
      await hashPassword(password);
      return { error: "Invalid email or password." };
    }
    const isValid = await verifyPassword(user.password, password);
    if (!isValid) {
      return { error: "Invalid email or password." };
    }

    const session = await createSession(user.id);
    await setSessionCookie(session.token, session.expiresAt);
  } catch (err) {
    console.error(err);
    return { error: "Something went wrong. Please try again." };
  }
  redirect("/dashboard");
}

export async function logoutAction() {
  await deleteSession();
  redirect("/login");
}
