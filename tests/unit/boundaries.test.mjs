import { describe, expect, it } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  checkBoundaries,
  inspectRepository,
} from "../../scripts/check-boundaries.mjs";

const root = process.cwd();
const rules = (files) =>
  checkBoundaries(root, files).map((violation) => violation.rule);

describe("architecture import boundaries", () => {
  it("permits the neutral Zod validator in business implementation modules", () => {
    expect(
      rules({
        "src/components/user-manager/schemas.ts":
          'import { z } from "zod"; export const input = z.string();',
      }),
    ).toEqual([]);
  });
  it("accepts the current repository graph", () => {
    expect(inspectRepository(root).violations).toEqual([]);
  });

  it.each([
    'import type { Prisma } from "@prisma/client";',
    'export { NextResponse } from "next/server";',
    'const client = import("@prisma/client");',
    'import api = require("next/server");',
    'type Client = import("@prisma/client").PrismaClient;',
    'const client = require("pg");',
  ])("rejects business database/framework imports: %s", (source) => {
    expect(
      rules({ "src/components/post-manager/post-manager.ts": source }),
    ).toContain("business-boundary");
  });

  it.each(["@/components/friend-manager/private", "../friend-manager/private"])(
    "rejects cross-component private import through %s",
    (specifier) => {
      expect(
        rules({
          "src/components/post-manager/post-manager.ts": `import { secret } from "${specifier}";`,
          "src/components/friend-manager/private.ts":
            "export const secret = 1;",
        }),
      ).toContain("business-boundary");
    },
  );

  it("rejects a shared-contract dependency on infrastructure through an alias", () => {
    expect(
      rules({
        "src/architecture/ports/example.ts":
          'export { db } from "@/infrastructure/database/client";',
        "src/infrastructure/database/client.ts": "export const db = {};",
      }),
    ).toContain("shared-contracts");
  });

  it("follows client runtime imports through a public re-export to server infrastructure", () => {
    expect(
      rules({
        "app/client.tsx":
          '"use client"; import { value } from "@/shared/public";',
        "src/shared/public.ts": 'export { value } from "./bridge";',
        "src/shared/bridge.ts":
          'export { value } from "@/infrastructure/config/server-env";',
        "src/infrastructure/config/server-env.ts":
          'import "server-only"; export const value = 1;',
      }),
    ).toContain("client-server-separation");
  });

  it("follows literal dynamic imports from reusable UI into server code", () => {
    expect(
      rules({
        "src/ui/components/example.tsx":
          'export const load = () => import("@/infrastructure/config/server-env");',
        "src/infrastructure/config/server-env.ts": "export const secret = 1;",
      }),
    ).toContain("client-server-separation");
  });

  it("rejects type-only client imports of internal credential contracts", () => {
    expect(
      rules({
        "app/client.tsx":
          '"use client"; import type { AccountRecord } from "@/architecture/contracts/internal";',
        "src/architecture/contracts/internal.ts":
          "export interface AccountRecord { passwordHash: string }",
      }),
    ).toContain("client-server-separation");
  });

  it("follows type-only barrels to internal credential contracts", () => {
    expect(
      rules({
        "app/client.tsx":
          '"use client"; import type { AccountRecord } from "@/shared/public";',
        "src/shared/public.ts":
          'export type { AccountRecord } from "@/architecture/contracts/internal";',
        "src/architecture/contracts/internal.ts":
          "export interface AccountRecord { passwordHash: string }",
      }),
    ).toContain("client-server-separation");
  });

  it.each(["node:crypto", "crypto", "fs", "fs/promises", "path"])(
    "rejects Node builtins in client dependencies: %s",
    (specifier) => {
      expect(
        rules({
          "app/client.tsx": `"use client"; import * as api from "${specifier}";`,
        }),
      ).toContain("client-server-separation");
    },
  );

  it("permits safe public DTO type imports and narrow shared business ports", () => {
    expect(
      rules({
        "app/client.tsx":
          '"use client"; import type { PublicUserDto } from "@/components/application-api/dto";',
        "src/components/application-api/dto.ts":
          "export interface PublicUserDto { id: string }",
        "src/components/post-manager/post-manager.ts":
          'import type { FriendLookup } from "@/architecture/ports/component-ports";',
        "src/architecture/ports/component-ports.ts":
          "export interface FriendLookup { getFriendIds(id: string): Promise<string[]> }",
      }),
    ).toEqual([]);
  });

  it("rejects application/API bypasses into Storage", () => {
    expect(
      rules({
        "app/api/feed/route.ts":
          'import { db } from "@/components/storage/private";',
        "src/components/storage/private.ts": "export const db = {};",
      }),
    ).toContain("web-entry");
  });

  it("rejects computed dynamic imports rather than silently skipping their graph", () => {
    expect(
      rules({
        "src/components/post-manager/post-manager.ts":
          "const load = (name: string) => import(name);",
      }),
    ).toContain("literal-imports");
  });

  it("rejects root helpers outside the inspected source graph", () => {
    const temporary = fs.mkdtempSync(
      path.join(os.tmpdir(), "mininet-boundaries-"),
    );
    try {
      fs.writeFileSync(
        path.join(temporary, "helper.ts"),
        'import "crypto"; export const value = 1;',
      );
      const violations = checkBoundaries(temporary, {
        "app/client.tsx": '"use client"; import { value } from "../helper";',
      });
      expect(violations.map((violation) => violation.rule)).toContain(
        "uninspected-local-import",
      );
    } finally {
      fs.unlinkSync(path.join(temporary, "helper.ts"));
      fs.rmdirSync(temporary);
    }
  });

  it("accepts a complete approved local source graph", () => {
    expect(
      rules({
        "app/client.tsx": '"use client"; import { value } from "@/ui/value";',
        "src/ui/value.ts": "export const value = 1;",
      }),
    ).toEqual([]);
  });

  it("rejects helper/barrel bypasses to private components and persistence", () => {
    const result = rules({
      "src/shared/bridge.ts":
        'export { db } from "@/infrastructure/database/client"; export { service } from "@/components/user-manager/private";',
      "src/infrastructure/database/client.ts": "export const db = {};",
      "src/components/user-manager/private.ts": "export const service = {};",
    });
    expect(result).toContain("database-boundary");
    expect(result).toContain("component-import");
  });
});
