import "dotenv/config";
import { createDatabaseClient } from "../src/infrastructure/database/prisma-client";
import { parseServerEnvironment } from "../src/infrastructure/config/env";
import { seedDemo, DEMO_USERS } from "./demo-data";

async function main() {
  const { DATABASE_URL } = parseServerEnvironment(process.env);
  const client = createDatabaseClient(DATABASE_URL);
  try {
    await seedDemo(client);
    console.log(
      `Seeded demonstration accounts: ${DEMO_USERS.map((user) => user.email).join(", ")}`,
    );
  } finally {
    await client.$disconnect();
  }
}
main().catch(() => {
  console.error(
    "Demo seeding failed. Check database readiness and migrations.",
  );
  process.exitCode = 1;
});
