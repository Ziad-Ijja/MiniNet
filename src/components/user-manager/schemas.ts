import { z } from "zod";

const email = z.string().trim().toLowerCase().email().max(254);
const password = z.string().min(12).max(128);

export const registrationSchema = z
  .object({
    email,
    username: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9_]{3,40}$/),
    displayName: z.string().trim().min(1).max(80),
    password,
  })
  .strict();

export const credentialsSchema = z.object({ email, password }).strict();
