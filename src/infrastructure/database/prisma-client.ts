import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

// Creating a client does not create application-wide singleton state. The owning
// server/test lifecycle must disconnect it when finished.
export function createDatabaseClient(connectionString: string) {
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString, max: 8 }),
  });
}
