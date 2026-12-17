import { hash, verify } from "@node-rs/argon2";
import crypto from "crypto";
import { prisma } from "./prisma";
import { cookies } from "next/headers";
import { cache } from "react";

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

function hashSessionToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: string) {
  const token = crypto.randomBytes(32).toString("hex");

  const THIRTY_DAYS = 1000 * 60 * 60 * 24 * 30;
  const expiresAt = new Date(Date.now() + THIRTY_DAYS);

  await prisma.session.create({
    data: {
      token: hashSessionToken(token),
      userId,
      expiresAt,
    },
  });
  return { token, expiresAt };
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
    await prisma.session.deleteMany({
      where: { token: hashSessionToken(token) },
    });

    cookieStore.delete("session_token");
  }
}

export async function revokeOtherSessions(userId: string) {
  const cookieStore = await cookies();
  const currentToken = cookieStore.get("session_token")?.value;
  const currentTokenHash = currentToken ? hashSessionToken(currentToken) : null;

  await prisma.session.deleteMany({
    where: {
      userId,
      ...(currentTokenHash ? { token: { not: currentTokenHash } } : {}),
    },
  });
}

export const getCurrentUser = cache(async () => {
  const cookieStore = await cookies();
  const token = cookieStore.get("session_token")?.value;

  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { token: hashSessionToken(token) },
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
});
