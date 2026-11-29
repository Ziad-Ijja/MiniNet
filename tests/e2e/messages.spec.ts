import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("private exchange, pagination and outsider denial survive reload and friendship removal", async ({
  browser,
  request,
  baseURL,
}) => {
  const origin = new URL(baseURL!).origin;
  const key = randomUUID().replaceAll("-", "").slice(0, 16);
  const password = "Message-browser-fixture-2026!";
  const inputs = ["alice", "bob", "carol"].map((name) => ({
    email: `m_${name}_${key}@example.test`,
    username: `m_${name}_${key}`,
    displayName: `Message ${name}`,
    password,
  }));
  const ids: string[] = [];
  for (const input of inputs) {
    const response = await request.post("/api/auth/register", {
      data: input,
      headers: { Origin: origin },
    });
    expect(response.status()).toBe(201);
    ids.push((await response.json()).data.id);
  }
  const contexts = await Promise.all(
    inputs.map(() => browser.newContext({ baseURL })),
  );
  try {
    const pages = await Promise.all(
      contexts.map((context) => context.newPage()),
    );
    for (let i = 0; i < pages.length; i++) {
      const page = pages[i];
      await page.goto("/messages");
      await expect(page).toHaveURL(/\/login$/);
      await page.getByLabel("Email", { exact: true }).fill(inputs[i].email);
      await page.getByLabel(/^Password/).fill(password);
      await page.getByRole("button", { name: "Log in", exact: true }).click();
      await expect(page).toHaveURL(/\/feed$/);
      await page.getByRole("link", { name: "Messages", exact: true }).click();
    }
    const [alice, bob, carol] = pages;
    async function select(page: typeof alice, username: string) {
      await page.getByLabel("Name or username").fill(username);
      await page
        .getByRole("button", { name: "Search people", exact: true })
        .click();
      await page
        .getByRole("button", { name: `Message @${username}`, exact: true })
        .click();
      await expect(
        page.getByRole("heading", { name: `Conversation with @${username}` }),
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Refresh conversation", exact: true }),
      ).toBeEnabled();
    }
    await select(alice, inputs[1].username);
    await expect(
      alice.getByText("No messages yet. Write the first one below."),
    ).toBeVisible();
    const literal = `<script>window.privateMessageExecuted=true</script> ${key}`;
    await alice.getByLabel("Your message", { exact: true }).fill(literal);
    await alice
      .getByRole("button", { name: "Send message", exact: true })
      .click();
    await expect(alice.getByRole("status")).toHaveText("Message sent.");
    await select(bob, inputs[0].username);
    await expect(bob.getByText(literal, { exact: true })).toBeVisible();
    expect(await bob.evaluate(() => "privateMessageExecuted" in window)).toBe(
      false,
    );
    await bob.getByLabel("Your message", { exact: true }).fill(`Reply ${key}`);
    await bob
      .getByRole("button", { name: "Send message", exact: true })
      .click();
    await expect(bob.getByRole("status")).toHaveText("Message sent.");
    const resolved = await alice.request.get(
      `/api/conversations?recipientId=${ids[1]}`,
    );
    const conversationId = (await resolved.json()).data.id as string;
    const historyPath = `/api/conversations/${conversationId}/messages`;
    expect((await request.get(historyPath)).status()).toBe(401);
    expect((await carol.request.get(historyPath)).status()).toBe(403);
    expect(
      (
        await carol.request.post(historyPath, {
          data: { content: "Intrusion" },
          headers: { Origin: origin },
        })
      ).status(),
    ).toBe(405);
    for (const data of [
      { recipientId: ids[1], content: "Forged", conversationId },
      { recipientId: ids[1], content: "Forged", senderId: ids[0] },
    ])
      expect(
        (
          await carol.request.post("/api/messages", {
            data,
            headers: { Origin: origin },
          })
        ).status(),
      ).toBe(400);
    expect(
      (
        await alice.request.post("/api/messages", {
          data: { recipientId: ids[1], content: "Cross origin" },
          headers: { Origin: "https://attacker.test" },
        })
      ).status(),
    ).toBe(403);
    const safeHistory = await alice.request.get(historyPath);
    expect(safeHistory.headers()["cache-control"]).toBe("no-store");
    expect(
      Object.keys((await safeHistory.json()).data.items[0]).sort(),
    ).toEqual(["content", "conversationId", "createdAt", "id", "senderId"]);
    expect(
      (
        await alice.request.post("/api/friends", {
          data: { friendId: ids[1] },
          headers: { Origin: origin },
        })
      ).status(),
    ).toBe(204);
    expect(
      (
        await alice.request.delete("/api/friends", {
          data: { friendId: ids[1] },
          headers: { Origin: origin },
        })
      ).status(),
    ).toBe(204);
    for (let index = 0; index < 21; index++)
      expect(
        (
          await alice.request.post("/api/messages", {
            data: { recipientId: ids[1], content: `Later ${index} ${key}` },
            headers: { Origin: origin },
          })
        ).status(),
      ).toBe(201);
    await alice.reload();
    await select(alice, inputs[1].username);
    await expect(alice.getByText(literal, { exact: true })).toBeVisible();
    await expect(
      alice.getByText(`Reply ${key}`, { exact: true }),
    ).toBeVisible();
    await alice
      .getByRole("button", { name: "Load more messages", exact: true })
      .click();
    await expect(
      alice.getByText(`Later 20 ${key}`, { exact: true }),
    ).toBeVisible();
    await expect(
      alice.getByRole("button", { name: "Load more messages", exact: true }),
    ).toHaveCount(0);
    await alice.screenshot({
      path: "output/playwright/stage9-messages-desktop.png",
      fullPage: true,
    });
    await alice.setViewportSize({ width: 375, height: 812 });
    expect(
      await alice.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await alice.screenshot({
      path: "output/playwright/stage9-messages-mobile.png",
      fullPage: true,
    });
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
  }
});
