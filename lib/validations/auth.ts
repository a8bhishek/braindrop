import { z } from "zod";

export const authSchema = z.object({
  email: z.email({ error: "Please enter a valid email address" }).trim(),
  password: z
    .string()
    .min(6, { error: "Password must be at least 6 characters long" })
    .max(100, { error: "Password is too long." }),
});

export type AuthInput = z.infer<typeof authSchema>;
