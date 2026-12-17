"use server";

import {
  getCurrentUser,
  hashPassword,
  revokeOtherSessions,
  verifyPassword,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { changePasswordSchema } from "@/lib/validations/auth.schema";
import { revalidatePath } from "next/cache";

export type ProfileActionState = {
  error?: string;
  success?: boolean;
} | null;

export async function updateProfileAction(
  _prevState: ProfileActionState,
  formData: FormData,
): Promise<ProfileActionState> {
  const user = await getCurrentUser();
  if (!user) {
    return { error: "Unauthorized" };
  }

  const rawName = formData.get("name");
  if (typeof rawName !== "string") {
    return { error: "Invalid name" };
  }

  const trimmedName = rawName.trim();
  if (trimmedName.length > 50) {
    return { error: "Name must be 50 characters or less." };
  }

  try {
    await prisma.user.update({
      where: { id: user.id },
      data: {
        name: trimmedName ? trimmedName : null,
      },
    });

    revalidatePath("/dashboard", "layout");
    return { success: true };
  } catch (error) {
    console.error("Error updating profile:", error);
    return { error: "Failed to update profile." };
  }
}

export async function changePasswordAction(
  _prevState: ProfileActionState,
  formData: FormData,
): Promise<ProfileActionState> {
  const user = await getCurrentUser();
  if (!user) {
    return { error: "Unauthorized" };
  }

  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Invalid input" };
  }

  const { currentPassword, newPassword } = parsed.data;

  if (currentPassword === newPassword) {
    return {
      error: "New password must be different from your current password.",
    };
  }

  try {
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { password: true },
    });

    if (!dbUser?.password) {
      return { error: "Password login is not configured for this account." };
    }

    const isValid = await verifyPassword(dbUser.password, currentPassword);

    if (!isValid) {
      return { error: "Current password is incorrect." };
    }

    const hashedPassword = await hashPassword(newPassword);

    await prisma.user.update({
      where: { id: user.id },
      data: { password: hashedPassword },
    });

    await revokeOtherSessions(user.id);

    return { success: true };
  } catch (error) {
    console.error("Error changing password:", error);
    return { error: "Failed to change password." };
  }
}
