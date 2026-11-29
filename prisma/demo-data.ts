import { hash } from "@node-rs/argon2";
import type { PrismaClient } from "@prisma/client";

export const DEMO_PASSWORD = "MiniNet-demo-2026!";
export const DEMO_USERS = [
  {
    id: "00000000-0000-4000-8000-000000000001",
    email: "alice@mininet.example.test",
    username: "alice_demo",
    displayName: "Alice Demo",
  },
  {
    id: "00000000-0000-4000-8000-000000000002",
    email: "bob@mininet.example.test",
    username: "bob_demo",
    displayName: "Bob Demo",
  },
  {
    id: "00000000-0000-4000-8000-000000000003",
    email: "carol@mininet.example.test",
    username: "carol_demo",
    displayName: "Carol Demo",
  },
] as const;

// Reserved demo IDs make repeated seeds additive/idempotent. Never reset tables,
// update existing account credentials, or create real sessions as part of seeding.
export async function seedDemo(client: PrismaClient) {
  const passwordHash = await hash(DEMO_PASSWORD, {
    // Algorithm.Argon2id = 2 in the library's ambient const enum. Use its literal
    // value to preserve isolatedModules compatibility without changing the hash.
    algorithm: 2,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });
  await client.$transaction(async (tx) => {
    for (const user of DEMO_USERS) {
      await tx.user.upsert({
        where: { id: user.id },
        create: { ...user, passwordHash },
        update: {},
      });
    }
    await tx.friendship.upsert({
      where: {
        userLowId_userHighId: {
          userLowId: DEMO_USERS[0].id,
          userHighId: DEMO_USERS[1].id,
        },
      },
      create: { userLowId: DEMO_USERS[0].id, userHighId: DEMO_USERS[1].id },
      update: {},
    });
    const contents = [
      { kind: "TEXT" as const, text: "A small hello from MiniNet.", url: null },
      {
        kind: "IMAGE" as const,
        text: "An image reference",
        url: "http://localhost:3000/icon.svg",
      },
      {
        kind: "LINK" as const,
        text: "A link to share",
        url: "https://example.com",
      },
    ];
    for (const [index, content] of contents.entries()) {
      const id = `00000000-0000-4000-8000-00000000001${index}`;
      await tx.post.upsert({
        where: { id },
        create: { id, authorId: DEMO_USERS[0].id, ...content },
        update: {},
      });
    }
    const conversation = await tx.conversation.upsert({
      where: {
        participantLowId_participantHighId: {
          participantLowId: DEMO_USERS[0].id,
          participantHighId: DEMO_USERS[1].id,
        },
      },
      create: {
        id: "00000000-0000-4000-8000-000000000020",
        participantLowId: DEMO_USERS[0].id,
        participantHighId: DEMO_USERS[1].id,
      },
      update: {},
    });
    await tx.message.upsert({
      where: { id: "00000000-0000-4000-8000-000000000030" },
      create: {
        id: "00000000-0000-4000-8000-000000000030",
        conversationId: conversation.id,
        senderId: DEMO_USERS[0].id,
        content: "Hello Bob! This is a seeded demonstration message.",
      },
      update: {},
    });
  });
}
