import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("maximum-length unbroken identity stays within the mobile page", async ({
  page,
}) => {
  const key = randomUUID().replaceAll("-", "");
  const email = `long_${key}@example.test`;
  const name = "W".repeat(80);
  const username = "w".repeat(8) + key;
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/register");
  await page.getByLabel("Display name", { exact: true }).fill(name);
  await page.getByLabel(/^Username/).fill(username);
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel(/^Password/).fill("Long-name-fixture-password!");
  await page
    .getByRole("button", { name: "Create account", exact: true })
    .click();
  await expect(page).toHaveURL(/\/login\?registered=1$/);
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel(/^Password/).fill("Long-name-fixture-password!");
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page).toHaveURL(/\/feed$/);
  await page.getByRole("link", { name: "Your account", exact: true }).click();
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    `Hello, ${name}.`,
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "output/playwright/stage5-long-identity-mobile.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Log out", exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test("registration, secure browser session, protected page and logout", async ({
  page,
  context,
}) => {
  const key = randomUUID().replaceAll("-", "");
  const email = `browser_${key}@example.test`;
  const password = "Browser-fixture-password-2026!";
  const navigationUrls: string[] = [];
  page.on("framenavigated", (frame) => {
    if (frame === page.mainFrame()) navigationUrls.push(frame.url());
  });
  await page.goto("/account");
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/register");
  await page
    .getByLabel("Display name", { exact: true })
    .fill("Browser Fixture");
  await page.getByLabel(/^Username/).fill(`u_${key}`);
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel(/^Password/).fill(password);
  await page
    .getByRole("button", { name: "Create account", exact: true })
    .click();
  await expect(page).toHaveURL(/\/login\?registered=1$/);
  await expect(page.getByRole("status")).toContainText("Your account is ready");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel(/^Password/).fill("Incorrect-fixture-value!");
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page.locator("#auth-form-error")).toContainText(
    "email or password does not match",
  );
  await expect(page.locator("#auth-form-error")).toBeFocused();
  await page.getByLabel(/^Password/).fill(password);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page).toHaveURL(/\/feed$/);
  await page.getByRole("link", { name: "Your account", exact: true }).click();
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Hello, Browser Fixture.",
  );
  const cookie = (await context.cookies()).find(
    (entry) => entry.name === "mininet_session",
  );
  expect(cookie?.httpOnly).toBe(true);
  expect(cookie?.secure).toBe(true);
  expect(cookie?.sameSite).toBe("Lax");
  expect(
    await page.evaluate(() => document.cookie.includes("mininet_session")),
  ).toBe(false);
  expect(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
  ).toBe(0);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.screenshot({
    path: "output/playwright/stage5-account-desktop.png",
  });
  await page.setViewportSize({ width: 375, height: 812 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "output/playwright/stage5-account-mobile.png",
  });
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Hello, Browser Fixture.",
  );
  await page.getByRole("button", { name: "Log out", exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect(
    (await context.cookies()).some((entry) => entry.name === "mininet_session"),
  ).toBe(false);
  await page.goto("/account");
  await expect(page).toHaveURL(/\/login$/);
  expect((await page.request.get("/api/auth/session")).status()).toBe(401);
  expect(
    navigationUrls.every(
      (url) =>
        !url.includes("password=") &&
        !url.includes(encodeURIComponent(password)) &&
        !url.includes(encodeURIComponent(email)),
    ),
  ).toBe(true);
});

test("server-rendered forms cannot submit credentials through a GET fallback", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    baseURL,
  });
  try {
    const page = await context.newPage();
    for (const mode of ["login", "register"]) {
      await page.goto(`/${mode}`);
      await expect(page.locator("form")).toHaveAttribute("method", "post");
      await expect(page.locator("form")).toHaveAttribute(
        "action",
        `/api/auth/${mode}`,
      );
      await expect(
        page.getByRole("button", {
          name: mode === "login" ? "Log in" : "Create account",
          exact: true,
        }),
      ).toBeDisabled();
    }
  } finally {
    await context.close();
  }
});
