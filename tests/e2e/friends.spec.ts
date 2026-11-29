import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("two accounts share mutual add/remove with safe authenticated HTTP", async ({
  browser,
  request,
  baseURL,
}) => {
  const origin = new URL(baseURL!).origin;
  const key = randomUUID().replaceAll("-", "").slice(0, 20);
  const password = "Friend-browser-fixture-2026!";
  const inputs = ["alice", "bob"].map((name) => ({
    email: `friends_${name}_${key}@example.test`,
    username: `f_${name}_${key}`,
    displayName: `Friend ${name}`,
    password,
  }));
  for (const input of inputs) {
    const response = await request.post("/api/auth/register", {
      data: input,
      headers: { Origin: origin },
    });
    expect(response.status()).toBe(201);
  }
  expect((await request.get("/api/friends")).status()).toBe(401);
  const contexts = await Promise.all([
    browser.newContext({ baseURL }),
    browser.newContext({ baseURL }),
  ]);
  try {
    const pages = await Promise.all(
      contexts.map((context) => context.newPage()),
    );
    for (let i = 0; i < 2; i++) {
      const page = pages[i];
      await page.goto("/friends");
      await expect(page).toHaveURL(/\/login$/);
      await page.getByLabel("Email", { exact: true }).fill(inputs[i].email);
      await page.getByLabel(/^Password/).fill(password);
      await page.getByRole("button", { name: "Log in", exact: true }).click();
      await expect(page).toHaveURL(/\/account$/);
      await page.getByRole("link", { name: "Manage friends" }).click();
      await expect(
        page.getByRole("heading", { name: "Your friends (0)" }),
      ).toBeVisible();
    }
    const [alice, bob] = pages;
    await alice.getByLabel("Name or username").fill(inputs[1].username);
    await alice.getByRole("button", { name: "Search", exact: true }).click();
    await alice
      .getByRole("button", { name: `Add @${inputs[1].username}`, exact: true })
      .click();
    await expect(alice.getByRole("status")).toContainText("are now friends");
    await expect(alice.getByText("Already friends")).toBeVisible();
    await bob.getByRole("button", { name: "Refresh friends" }).click();
    await expect(
      bob.getByRole("button", {
        name: `Remove @${inputs[0].username}`,
        exact: true,
      }),
    ).toBeVisible();

    const identity = await alice.request.get("/api/auth/session");
    const self = (await identity.json()).data.id as string;
    const list = await alice.request.get("/api/friends");
    expect(list.headers()["cache-control"]).toBe("no-store");
    const data = (await list.json()).data;
    expect(Object.keys(data[0]).sort()).toEqual([
      "createdAt",
      "displayName",
      "id",
      "username",
    ]);
    const target = data[0].id as string;
    for (const body of [
      { friendId: target, userId: target },
      { friendId: self },
    ]) {
      expect(
        (
          await alice.request.post("/api/friends", {
            data: body,
            headers: { Origin: origin },
          })
        ).status(),
      ).toBe(400);
    }
    expect(
      (
        await alice.request.delete("/api/friends", {
          data: { friendId: target },
          headers: { Origin: "https://attacker.test" },
        })
      ).status(),
    ).toBe(403);
    expect(
      (
        await alice.request.get("/api/users/search?q=bob&userId=forged")
      ).status(),
    ).toBe(400);
    await alice.screenshot({
      path: "output/playwright/stage7-friends-desktop.png",
      fullPage: true,
    });
    await alice.setViewportSize({ width: 375, height: 812 });
    expect(
      await alice.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await alice.screenshot({
      path: "output/playwright/stage7-friends-mobile.png",
      fullPage: true,
    });

    await bob
      .getByRole("button", {
        name: `Remove @${inputs[0].username}`,
        exact: true,
      })
      .click();
    await expect(
      bob.getByRole("heading", { name: "Your friends (0)" }),
    ).toBeVisible();
    await alice.getByRole("button", { name: "Refresh friends" }).click();
    await expect(
      alice.getByRole("heading", { name: "Your friends (0)" }),
    ).toBeVisible();
    await expect(
      alice.getByRole("button", {
        name: `Add @${inputs[1].username}`,
        exact: true,
      }),
    ).toBeVisible();
    await alice.getByLabel("Name or username").fill(`nonexistent_${key}`);
    await alice.getByRole("button", { name: "Search", exact: true }).click();
    await expect(
      alice.getByText("No people found. Try another name or username."),
    ).toBeVisible();
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
  }
});
