import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { hash, hashSync, verify } from "@node-rs/argon2";
import type { UserSecurity } from "@/architecture/contracts/internal";

export const SESSION_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;
const options = {
  // The package's Algorithm enum is ambient const; literal 2 is Argon2id.
  algorithm: 2 as const,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
};

export function createUserSecurity(): UserSecurity {
  return {
    passwords: {
      dummyHash: hashSync("Non-account timing fallback only", options),
      hash: (password) => hash(password, options),
      verify: async (encoded, password) => {
        try {
          return await verify(encoded, password);
        } catch {
          return false;
        }
      },
    },
    tokens: {
      create: () => randomBytes(32).toString("base64url"),
      hash: (token) => createHash("sha256").update(token).digest("hex"),
    },
    now: () => new Date(),
    sessionLifetimeMs: SESSION_LIFETIME_MS,
  };
}
