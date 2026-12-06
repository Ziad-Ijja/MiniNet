import "server-only";

import { createHash } from "node:crypto";
import { DomainError } from "@/architecture/errors/domain-error";
import type { PageQuery } from "@/architecture/contracts/domain";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function uuid(value: string): string {
  if (typeof value !== "string" || !uuidPattern.test(value)) {
    throw new DomainError("VALIDATION_ERROR");
  }
  return value.toLowerCase();
}

export function canonicalPair(a: string, b: string): [string, string] {
  const first = uuid(a);
  const second = uuid(b);
  if (first === second) throw new DomainError("VALIDATION_ERROR");
  return first < second ? [first, second] : [second, first];
}

export function scopeHash(
  kind: "feed" | "messages" | "inbox",
  ids: readonly string[],
): string {
  return createHash("sha256")
    .update(JSON.stringify([kind, [...new Set(ids)].sort()]))
    .digest("hex");
}

export interface Cursor {
  readonly id: string;
  readonly createdAt: Date;
}

export function encodeCursor(row: Cursor, scope: string): string {
  return Buffer.from(
    JSON.stringify({
      v: 1,
      id: row.id,
      at: row.createdAt.toISOString(),
      scope,
    }),
  ).toString("base64url");
}

export function decodeCursor(page: PageQuery, scope: string): Cursor | null {
  if (!Number.isInteger(page.limit) || page.limit < 1 || page.limit > 50) {
    throw new DomainError("VALIDATION_ERROR");
  }
  if (page.cursor === null) return null;
  try {
    if (
      typeof page.cursor !== "string" ||
      page.cursor.length === 0 ||
      page.cursor.length > 2048 ||
      !/^[A-Za-z0-9_-]+$/.test(page.cursor)
    )
      throw new Error();
    const decoded = Buffer.from(page.cursor, "base64url");
    if (decoded.toString("base64url") !== page.cursor) throw new Error();
    const value = JSON.parse(decoded.toString("utf8"));
    if (
      value.v !== 1 ||
      value.scope !== scope ||
      typeof value.at !== "string" ||
      new Date(value.at).toISOString() !== value.at
    )
      throw new Error();
    return { id: uuid(value.id), createdAt: new Date(value.at) };
  } catch {
    throw new DomainError("VALIDATION_ERROR");
  }
}
