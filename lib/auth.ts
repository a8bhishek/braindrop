import { hash, verify } from "@node-rs/argon2";
import crypto from "crypto";
import { prisma } from "./prisma";
import { cookies } from "next/headers";

const ARGON2_OPTIONS = {
  memoryCost: 19456,
  timeCost: 2,
  outLen: 32,
  parallelism: 1,
};

export async function hashPassword(password: string): Promise<string> {
  return await hash(password, ARGON2_OPTIONS);
}

export async function verifyPassword(
  storedPassword: string,
  passwordAttempt: string,
): Promise<boolean> {
  return await verify(storedPassword, passwordAttempt);
}

export async function createSession(userId: string) {
  const token = crypto.randomBytes(32).toString("hex");

  const THIRTY_DAYS = 1000 * 60 * 60 * 24 * 30;
  const expiresAt = new Date(Date.now() + THIRTY_DAYS);

  const session = await prisma.session.create({
    data: {
      token,
      userId,
      expiresAt,
    },
  });
  return session;
}

export async function setSessionCookie(token: string, expiresAt: Date) {
  const cookieStore = await cookies();

  cookieStore.set("session_token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function deleteSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get("session_token")?.value;

  if (token) {
    try {
      await prisma.session.delete({
        where: { token },
      });
    } catch {}
    cookieStore.delete("session_token");
  }
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get("session_token")?.value;

  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { token },
    select: {
      expiresAt: true,
      user: {
        select: {
          id: true,
          email: true,
          name: true,
        },
      },
    },
  });

  if (!session || session.expiresAt < new Date()) {
    return null;
  }
  return session.user;
}
