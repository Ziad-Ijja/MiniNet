import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("complete submission journey connects all five requirements", async ({
  browser,
  baseURL,
}) => {
  const key = randomUUID().replaceAll("-", "").slice(0, 16);
  const password = "Submission-browser-fixture-2026!";
  const accounts = ["author", "reader", "outsider"].map((role) => ({
    username: `demo_${role}_${key}`,
    email: `demo_${role}_${key}@example.test`,
    displayName: `Demo ${role}`,
  }));
  const contexts = await Promise.all(
    accounts.map(() => browser.newContext({ baseURL })),
  );
  try {
    const pages = await Promise.all(
      contexts.map((context) => context.newPage()),
    );
    for (let i = 0; i < pages.length; i++) {
      const page = pages[i];
      await page.goto("/register");
      await page
        .getByLabel("Display name", { exact: true })
        .fill(accounts[i].displayName);
      await page.getByLabel(/^Username/).fill(accounts[i].username);
      await page.getByLabel("Email", { exact: true }).fill(accounts[i].email);
      await page.getByLabel(/^Password/).fill(password);
      await page
        .getByRole("button", { name: "Create account", exact: true })
        .click();
      await expect(page).toHaveURL(/\/login\?registered=1$/);
      await page.getByLabel("Email", { exact: true }).fill(accounts[i].email);
      await page.getByLabel(/^Password/).fill(password);
      await page.getByRole("button", { name: "Log in", exact: true }).click();
      await expect(page).toHaveURL(/\/feed$/);
    }
    const [author, reader, outsider] = pages;
    await reader.goto("/friends");
    await reader.getByLabel("Name or username").fill(accounts[0].username);
    await reader.getByRole("button", { name: "Search", exact: true }).click();
    await reader
      .getByRole("button", {
        name: `Add @${accounts[0].username}`,
        exact: true,
      })
      .click();
    await expect(reader.getByRole("status")).toContainText("are now friends");

    const publication = `Submission update ${key}`;
    await author.getByLabel("Your update", { exact: true }).fill(publication);
    await author.getByRole("button", { name: "Publish", exact: true }).click();
    await expect(author.getByRole("status")).toContainText("Published.");
    await reader.goto("/feed");
    await expect(reader.getByText(publication, { exact: true })).toBeVisible();
    await outsider.reload();
    await expect(
      outsider.getByText("No updates from friends yet.", { exact: false }),
    ).toBeVisible();
    await expect(outsider.getByText(publication, { exact: true })).toHaveCount(
      0,
    );

    async function openConversation(page: typeof author, username: string) {
      await page.goto("/messages");
      await page.getByLabel("Name or username").fill(username);
      await page
        .getByRole("button", { name: "Search people", exact: true })
        .click();
      await page
        .getByRole("button", { name: `Message @${username}`, exact: true })
        .click();
      await expect(
        page.getByRole("button", { name: "Refresh conversation", exact: true }),
      ).toBeEnabled();
    }
    const privateText = `Private submission ${key}`;
    const reply = `Received ${key}`;
    await openConversation(author, accounts[1].username);
    await author.getByLabel("Your message", { exact: true }).fill(privateText);
    await author
      .getByRole("button", { name: "Send message", exact: true })
      .click();
    await expect(author.getByRole("status")).toHaveText("Message sent.");
    await openConversation(reader, accounts[0].username);
    await expect(reader.getByText(privateText, { exact: true })).toBeVisible();
    await reader.getByLabel("Your message", { exact: true }).fill(reply);
    await reader
      .getByRole("button", { name: "Send message", exact: true })
      .click();
    await expect(reader.getByRole("status")).toHaveText("Message sent.");
    await author
      .getByRole("button", { name: "Refresh conversation", exact: true })
      .click();
    await expect(author.getByText(reply, { exact: true })).toBeVisible();
    const identity = (
      await (await reader.request.get("/api/auth/session")).json()
    ).data;
    const conversation = (
      await (
        await author.request.get(
          `/api/conversations?recipientId=${identity.id}`,
        )
      ).json()
    ).data;
    expect(
      (
        await outsider.request.get(
          `/api/conversations/${conversation.id}/messages`,
        )
      ).status(),
    ).toBe(403);

    await reader.goto("/friends");
    await reader
      .getByRole("button", {
        name: `Remove @${accounts[0].username}`,
        exact: true,
      })
      .click();
    await expect(
      reader.getByRole("heading", { name: "Your friends (0)" }),
    ).toBeVisible();
    await reader.goto("/feed");
    await expect(
      reader.getByText("No updates from friends yet.", { exact: false }),
    ).toBeVisible();
    await expect(reader.getByText(publication, { exact: true })).toHaveCount(0);
    await openConversation(reader, accounts[0].username);
    await expect(reader.getByText(privateText, { exact: true })).toBeVisible();
    for (const page of pages) {
      await page.goto("/account");
      await page.getByRole("button", { name: "Log out", exact: true }).click();
      await expect(page).toHaveURL(/\/login$/);
      await page.goto("/messages");
      await expect(page).toHaveURL(/\/login$/);
    }
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
  }
});
