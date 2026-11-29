import { describe, expect, it } from "vitest";
import {
  canonicalPair,
  decodeCursor,
  encodeCursor,
  scopeHash,
  uuid,
} from "@/components/storage/cursor";
import { DomainError } from "@/architecture/errors/domain-error";

const id = "a0000000-0000-4000-8000-000000000001";
const other = "b0000000-0000-4000-8000-000000000001";
const scope = scopeHash("feed", [id, other]);
const date = new Date("2026-11-28T10:00:00.123Z");

describe("Storage cursor and UUID contracts", () => {
  it("normalizes UUID text before canonical ordering and rejects a self pair", () => {
    expect(uuid(id.toUpperCase())).toBe(id);
    expect(canonicalPair(other.toUpperCase(), id)).toEqual([id, other]);
    expect(() => canonicalPair(id, id.toUpperCase())).toThrow(DomainError);
    expect(() => uuid("invalid")).toThrow(DomainError);
  });

  it("round-trips a versioned timestamp/ID cursor in the same dataset", () => {
    const cursor = encodeCursor({ id, createdAt: date }, scope);
    expect(decodeCursor({ limit: 20, cursor }, scope)).toEqual({
      id,
      createdAt: date,
    });
    expect(decodeCursor({ limit: 20, cursor: null }, scope)).toBeNull();
    expect(scopeHash("feed", [other, id, id])).toBe(scope);
    expect(scopeHash("messages", [id, other])).not.toBe(scope);
  });

  it.each([
    { v: 2, id, at: date.toISOString(), scope },
    { v: 1, id: "invalid", at: date.toISOString(), scope },
    { v: 1, id, at: "2026-02-31", scope },
    { v: 1, id, at: date.toISOString(), scope: "other" },
    null,
  ])("rejects malformed cursor structure or dataset: %j", (value) => {
    const cursor = Buffer.from(JSON.stringify(value)).toString("base64url");
    expect(() => decodeCursor({ limit: 20, cursor }, scope)).toThrow(
      DomainError,
    );
  });

  it.each(["!", "", "x".repeat(2049)])(
    "rejects malformed transport cursor",
    (cursor) => {
      expect(() => decodeCursor({ limit: 20, cursor }, scope)).toThrow(
        DomainError,
      );
    },
  );

  it.each([0, -1, 51, 1.5, NaN, Infinity])(
    "rejects invalid page size %s",
    (limit) => {
      expect(() => decodeCursor({ limit, cursor: null }, scope)).toThrow(
        DomainError,
      );
    },
  );
});
