import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("three accounts publish every kind and enforce friend-only pagination", async ({
  browser,
  request,
  baseURL,
}) => {
  test.setTimeout(90000);
  const origin = new URL(baseURL!).origin;
  const key = randomUUID().replaceAll("-", "").slice(0, 16);
  const password = "Post-browser-fixture-2026!";
  const accounts = ["alice", "bob", "carol"].map((name) => ({
    email: `posts_${name}_${key}@example.test`,
    username: `p_${name}_${key}`,
    displayName: `Post ${name}`,
    password,
  }));
  const ids: string[] = [];
  for (const input of accounts) {
    const response = await request.post("/api/auth/register", {
      data: input,
      headers: { Origin: origin },
    });
    expect(response.status()).toBe(201);
    ids.push((await response.json()).data.id);
  }
  expect((await request.get("/api/feed")).status()).toBe(401);
  expect(
    (
      await request.post("/api/posts", {
        data: { kind: "TEXT", text: "guest", url: null },
        headers: { Origin: origin },
      })
    ).status(),
  ).toBe(401);
  const contexts = await Promise.all(
    accounts.map(() => browser.newContext({ baseURL })),
  );
  try {
    const pages = await Promise.all(
      contexts.map((context) => context.newPage()),
    );
    for (let i = 0; i < 3; i++) {
      const response = await contexts[i].request.post("/api/auth/login", {
        data: { email: accounts[i].email, password },
        headers: { Origin: origin },
      });
      expect(response.status()).toBe(200);
      await pages[i].goto("/feed");
      await expect(
        pages[i].getByText("No updates from friends yet.", { exact: false }),
      ).toBeVisible();
    }
    const [alice, bob, carol] = pages;
    expect(
      (
        await bob.request.post("/api/friends", {
          data: { friendId: ids[0] },
          headers: { Origin: origin },
        })
      ).status(),
    ).toBe(204);
    const safeText = `${key} <script>alert('plain text')</script>`;
    await alice.getByLabel("Your update", { exact: true }).fill(safeText);
    await alice.getByRole("button", { name: "Publish", exact: true }).click();
    await expect(alice.getByRole("status")).toContainText("Published.");
    await alice.getByLabel("Post type").selectOption("IMAGE");
    await alice.getByLabel("Caption (optional)").fill(`Image ${key}`);
    await alice.getByLabel("Image URL").fill(`${origin}/icon.svg`);
    await alice.getByRole("button", { name: "Publish", exact: true }).click();
    await expect(alice.getByLabel("Image URL")).toHaveValue("");
    await alice.getByLabel("Post type").selectOption("LINK");
    await alice.getByLabel("Caption (optional)").fill(`Link ${key}`);
    await alice.getByLabel("Link URL").fill(`${origin}/`);
    await alice.getByRole("button", { name: "Publish", exact: true }).click();
    await expect(alice.getByLabel("Link URL")).toHaveValue("");
    await expect(
      alice.getByText("No updates from friends yet.", { exact: false }),
    ).toBeVisible();

    const outsider = await carol.request.post("/api/posts", {
      data: { kind: "TEXT", text: `Private outsider ${key}`, url: null },
      headers: { Origin: origin },
    });
    expect(outsider.status()).toBe(201);
    await bob.getByRole("button", { name: "Refresh feed" }).click();
    await expect(bob.getByText(safeText, { exact: true })).toBeVisible();
    await expect(bob.getByAltText(`Image ${key}`)).toBeVisible();
    await expect(
      bob.getByRole("link", { name: `${origin}/`, exact: true }),
    ).toHaveAttribute("rel", "noopener noreferrer");
    const articles = bob.getByRole("article");
    await expect(articles).toHaveCount(3);
    await expect(articles.first()).toContainText(`Link ${key}`);
    await expect(articles.last()).toContainText(safeText);
    expect(await articles.locator("script").count()).toBe(0);
    expect(await articles.locator("time").count()).toBe(3);
    await expect(bob.getByText(`Private outsider ${key}`)).toHaveCount(0);
    await carol.getByRole("button", { name: "Refresh feed" }).click();
    await expect(carol.getByRole("article")).toHaveCount(0);

    for (let i = 0; i < 21; i++) {
      const created = await alice.request.post("/api/posts", {
        data: { kind: "TEXT", text: `Page ${i} ${key}`, url: null },
        headers: { Origin: origin },
      });
      expect(created.status()).toBe(201);
    }
    await bob.getByRole("button", { name: "Refresh feed" }).click();
    await expect(bob.getByRole("article")).toHaveCount(20);
    const first = await bob.request.get("/api/feed?limit=1");
    expect(first.headers()["cache-control"]).toBe("no-store");
    const page = (await first.json()).data;
    expect(page.nextCursor).toBeTruthy();
    expect(Object.keys(page.items[0].author).sort()).toEqual([
      "createdAt",
      "displayName",
      "id",
      "username",
    ]);
    await bob.getByRole("button", { name: "Load more" }).click();
    await expect(bob.getByRole("article")).toHaveCount(24);
    await expect(bob.getByText(safeText, { exact: true })).toBeVisible();
    await expect(bob.getByRole("button", { name: "Load more" })).toHaveCount(0);
    await bob.setViewportSize({ width: 1440, height: 1000 });
    await bob.locator("#main-content").focus();
    await bob.evaluate(() => window.scrollTo(0, 0));
    await bob.screenshot({
      path: "output/playwright/stage8-feed-desktop.png",
      fullPage: true,
    });
    await bob.setViewportSize({ width: 375, height: 812 });
    expect(
      await bob.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await bob.screenshot({
      path: "output/playwright/stage8-feed-mobile.png",
      fullPage: true,
    });

    for (const body of [
      { kind: "TEXT", text: "forged", url: null, authorId: ids[2] },
      { kind: "LINK", text: null, url: "javascript:alert(1)" },
    ])
      expect(
        (
          await alice.request.post("/api/posts", {
            data: body,
            headers: { Origin: origin },
          })
        ).status(),
      ).toBe(400);
    expect(
      (
        await alice.request.post("/api/posts", {
          data: { kind: "TEXT", text: "cross-origin", url: null },
          headers: { Origin: "https://attacker.test" },
        })
      ).status(),
    ).toBe(403);
    expect(
      (
        await carol.request.get(
          `/api/feed?cursor=${encodeURIComponent(page.nextCursor)}`,
        )
      ).status(),
    ).toBe(400);
    expect((await bob.request.get("/api/feed?authorId=forged")).status()).toBe(
      400,
    );
    expect(
      (
        await bob.request.delete("/api/friends", {
          data: { friendId: ids[0] },
          headers: { Origin: origin },
        })
      ).status(),
    ).toBe(204);
    expect(
      (
        await bob.request.get(
          `/api/feed?cursor=${encodeURIComponent(page.nextCursor)}`,
        )
      ).status(),
    ).toBe(400);
    await bob.getByRole("button", { name: "Refresh feed" }).click();
    await expect(bob.getByRole("article")).toHaveCount(0);
    await expect(
      bob.getByText("No updates from friends yet.", { exact: false }),
    ).toBeVisible();
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
  }
});
