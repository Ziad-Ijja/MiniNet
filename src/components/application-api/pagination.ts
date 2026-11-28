import type { PageQuery } from "@/architecture/contracts/domain";
import { DomainError } from "@/architecture/errors/domain-error";
import type { PageRequest } from "./ports";

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 50;

// Cursor semantics/decoding belong to a tested persistence implementation in
// Stage 4. This boundary helper only validates its bounded opaque transport shape.
export function normalizePageRequest(request: PageRequest): PageQuery {
  const limit = request.limit === undefined ? DEFAULT_PAGE_SIZE : request.limit;
  const cursor = request.cursor ?? null;
  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > MAX_PAGE_SIZE ||
    (cursor !== null &&
      (typeof cursor !== "string" ||
        cursor.length === 0 ||
        cursor.length > 2048))
  ) {
    throw new DomainError("VALIDATION_ERROR");
  }
  return { limit, cursor };
}
