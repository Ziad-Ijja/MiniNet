import { z } from "zod";

const serverEnvironmentSchema = z.object({
  DATABASE_URL: z
    .string()
    .url()
    .refine(
      (value) => /^postgres(?:ql)?:\/\//i.test(value),
      "A PostgreSQL connection URL is required",
    ),
});

// Parsing is separate from process.env access so configuration can be tested
// without global state or exposing server configuration to the browser.
export function parseServerEnvironment(input: Record<string, unknown>) {
  const result = serverEnvironmentSchema.safeParse(input);

  if (!result.success) {
    const fields = [
      ...new Set(result.error.issues.map((issue) => issue.path.join("."))),
    ];
    throw new Error(
      `Invalid server configuration: ${fields.join(", ")}. Check .env.example.`,
    );
  }

  return result.data;
}
