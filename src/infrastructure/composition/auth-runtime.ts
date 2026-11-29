import "server-only";

import { createApplicationApi } from "@/components/application-api/message-api";
import { MessageService } from "@/components/message-service/message-service";
import { PostManager } from "@/components/post-manager/post-manager";
import { FriendManager } from "@/components/friend-manager/friend-manager";
import { UserManager } from "@/components/user-manager/user-manager";
import { PrismaStorage } from "@/components/storage/prisma-storage";
import { createDatabaseClient } from "@/infrastructure/database/prisma-client";
import { getServerEnvironment } from "@/infrastructure/config/server-env";
import { createUserSecurity } from "@/infrastructure/security/user-security";
import { composeApplication } from "./container";

const poolScope = globalThis as typeof globalThis & {
  mininetAuthDatabase?: {
    url: string;
    client: ReturnType<typeof createDatabaseClient>;
  };
};

function constructRuntime() {
  const env = getServerEnvironment();
  let client: ReturnType<typeof createDatabaseClient>;
  if (process.env.NODE_ENV !== "production") {
    const previous = poolScope.mininetAuthDatabase;
    if (previous?.url === env.DATABASE_URL) client = previous.client;
    else {
      if (previous) void previous.client.$disconnect().catch(() => undefined);
      client = createDatabaseClient(env.DATABASE_URL);
      poolScope.mininetAuthDatabase = { url: env.DATABASE_URL, client };
    }
  } else client = createDatabaseClient(env.DATABASE_URL);
  const security = createUserSecurity();
  return {
    api: composeApplication(new PrismaStorage(client), {
      userManager: ({ storage }) => new UserManager(storage, security),
      friendManager: ({ storage }) => {
        const manager = new FriendManager(storage);
        return {
          friendServices: manager,
          friendLookup: { getFriendIds: (id) => manager.getFriendIds(id) },
        };
      },
      postManager: ({ storage, friendLookup }) =>
        new PostManager(storage, friendLookup),
      messageService: ({ storage }) => new MessageService(storage),
      applicationApi: createApplicationApi,
    }),
    origin: env.APP_ORIGIN,
    secureCookies: process.env.NODE_ENV === "production",
  };
}

// Module-local closures are rebuilt by HMR; only the dev DB pool is global.
// No user identity/session result is cached at either scope.
let runtime: ReturnType<typeof constructRuntime> | undefined;
export function getAuthenticationRuntime() {
  return (runtime ??= constructRuntime());
}
