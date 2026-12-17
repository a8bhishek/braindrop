import { z } from "zod";

export const authSchema = z.object({
  email: z
    .email({ error: "Please enter a valid email address" })
    .trim()
    .toLowerCase(),
  password: z
    .string()
    .min(6, { error: "Password must be at least 6 characters long" })
    .max(100, { error: "Password is too long." }),
});

export const signupSchema = authSchema
  .extend({
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required").max(100),
    newPassword: z
      .string()
      .min(6, "New password must be at least 6 characters long")
      .max(100, "Password is too long"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "New passwords do not match",
    path: ["confirmPassword"],
  });

export type AuthInput = z.infer<typeof authSchema>;
export type SignupInput = z.infer<typeof signupSchema>;
