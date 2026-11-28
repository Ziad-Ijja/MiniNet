import { describe, expect, it } from "vitest";
import {
  DomainError,
  type DomainErrorCode,
} from "@/architecture/errors/domain-error";
import {
  toConversationDto,
  toMessageDto,
  toPageDto,
  toPostDto,
  toPublicUserDto,
} from "@/components/application-api/dto";
import { mapHttpError } from "@/components/application-api/http-error-mapper";
import { normalizePageRequest } from "@/components/application-api/pagination";
import type { PageRequest } from "@/components/application-api/ports";

const date = new Date("2026-11-28T10:00:00Z");
const account = {
  id: "u1",
  username: "alice",
  displayName: "Alice",
  createdAt: date,
  email: "private@example.com",
  passwordHash: "hash-never-public",
  rawToken: "token-never-public",
};

describe("ApplicationAPI transport helpers", () => {
  it("whitelists public user fields even when a runtime account has extra secrets", () => {
    expect(toPublicUserDto(account)).toEqual({
      id: "u1",
      username: "alice",
      displayName: "Alice",
      createdAt: date.toISOString(),
    });
    expect(JSON.stringify(toPublicUserDto(account))).not.toMatch(
      /private@|hash-never|token-never|passwordHash|rawToken/,
    );
  });

  it("maps dates and strips extra post/author fields rather than spreading records", () => {
    const post = {
      id: "p1",
      authorId: "u1",
      author: account,
      kind: "TEXT" as const,
      text: "hello",
      url: null,
      createdAt: date,
      updatedAt: date,
      internalAudit: "never-public",
    };
    const dto = toPostDto(post);
    expect(dto).toEqual({
      id: "p1",
      author: toPublicUserDto(account),
      kind: "TEXT",
      text: "hello",
      url: null,
      createdAt: date.toISOString(),
      updatedAt: date.toISOString(),
    });
    expect(
      JSON.stringify(
        toPageDto({ items: [post], nextCursor: "opaque-cursor" }, toPostDto),
      ),
    ).not.toMatch(/never-public|private@|internalAudit/);
  });

  it("maps message/conversation DTOs by explicit public fields", () => {
    expect(
      toMessageDto({
        id: "m1",
        conversationId: "c1",
        senderId: "u1",
        content: "hello",
        createdAt: date,
      }),
    ).toEqual({
      id: "m1",
      conversationId: "c1",
      senderId: "u1",
      content: "hello",
      createdAt: date.toISOString(),
    });
    expect(
      toConversationDto({
        id: "c1",
        participantLowId: "u1",
        participantHighId: "u2",
        createdAt: date,
        updatedAt: date,
      }).updatedAt,
    ).toBe(date.toISOString());
  });

  it.each([
    ["VALIDATION_ERROR", 400],
    ["AUTHENTICATION_ERROR", 401],
    ["AUTHORIZATION_ERROR", 403],
    ["NOT_FOUND", 404],
    ["CONFLICT", 409],
    ["UNEXPECTED_ERROR", 500],
  ] as const)("maps %s to HTTP %i", (code: DomainErrorCode, status) => {
    expect(mapHttpError(new DomainError(code))).toMatchObject({
      status,
      body: { data: null, error: { code } },
    });
  });

  it("never returns unexpected error messages, database details, or stacks", () => {
    const result = mapHttpError(
      new Error("postgres://admin:secret@host failed SELECT private_message"),
    );
    expect(result).toEqual({
      status: 500,
      body: {
        data: null,
        error: {
          code: "UNEXPECTED_ERROR",
          message: "An unexpected error occurred.",
        },
      },
    });
  });

  it("normalizes bounded pagination and preserves an opaque cursor", () => {
    expect(normalizePageRequest({})).toEqual({ limit: 20, cursor: null });
    expect(
      normalizePageRequest({ limit: 50, cursor: "opaque-cursor" }),
    ).toEqual({ limit: 50, cursor: "opaque-cursor" });
  });

  it.each([0, -1, 51, 1.5, NaN, Infinity])(
    "rejects malformed page size %s",
    (limit) => {
      expect(() => normalizePageRequest({ limit })).toThrow(DomainError);
    },
  );

  it.each(["20", null, {}, true])(
    "rejects unvalidated non-number page sizes",
    (limit) => {
      // Deliberately model a malformed runtime value crossing a future HTTP parser.
      expect(() =>
        normalizePageRequest({ limit } as unknown as PageRequest),
      ).toThrow(DomainError);
    },
  );

  it.each(["", "x".repeat(2049)])(
    "rejects empty/oversized cursors",
    (cursor) => {
      expect(() => normalizePageRequest({ cursor })).toThrow(DomainError);
    },
  );
});
