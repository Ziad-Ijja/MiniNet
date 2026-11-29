import { describe, expect, it } from "vitest";

import { parseServerEnvironment } from "@/infrastructure/config/env";

describe("server environment", () => {
  it.each(["postgresql", "postgres"])(
    "accepts a %s connection URL",
    (protocol) => {
      const url = `${protocol}://demo:local@localhost:5432/mininet?schema=public`;
      expect(parseServerEnvironment({ DATABASE_URL: url })).toEqual({
        DATABASE_URL: url,
        APP_ORIGIN: "http://localhost:3000",
      });
    },
  );

  it.each([
    undefined,
    "",
    "not-a-url",
    "https://example.com",
    "file:///tmp/db",
  ])(
    "rejects missing, malformed, or non-PostgreSQL configuration: %s",
    (DATABASE_URL) => {
      expect(() => parseServerEnvironment({ DATABASE_URL })).toThrow(
        "Invalid server configuration: DATABASE_URL",
      );
    },
  );

  it("does not disclose credentials in a configuration error", () => {
    expect(() =>
      parseServerEnvironment({
        DATABASE_URL: "https://user:private-password@example.com",
      }),
    ).toThrow(
      /^Invalid server configuration: DATABASE_URL\. Check \.env\.example\.$/,
    );
  });

  it("returns only the server configuration contract", () => {
    expect(
      parseServerEnvironment({
        DATABASE_URL: "postgresql://localhost/mininet",
        UNRELATED_SECRET: "do-not-return",
      }),
    ).toEqual({
      DATABASE_URL: "postgresql://localhost/mininet",
      APP_ORIGIN: "http://localhost:3000",
    });
  });

  it.each([
    "not-a-url",
    "https://example.com/path",
    "https://user:secret@example.com",
    "file:///tmp",
    "https://example.com/",
  ])("rejects invalid origin %s", (APP_ORIGIN) => {
    expect(() =>
      parseServerEnvironment({
        DATABASE_URL: "postgresql://localhost/mininet",
        APP_ORIGIN,
      }),
    ).toThrow("Invalid server configuration: APP_ORIGIN");
  });
});
