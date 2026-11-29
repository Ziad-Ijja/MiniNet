import { NextRequest, NextResponse } from "next/server";
import { DomainError } from "@/architecture/errors/domain-error";
import { jsonBody, SESSION_COOKIE } from "./auth-http";
import { mapHttpError } from "./http-error-mapper";
import type { PostRequests } from "./ports";

export async function handlePostRoute(
  operation: "create" | "feed",
  request: NextRequest,
  runtimeProvider: () => { api: PostRequests; origin: string },
) {
  const headers = { "Cache-Control": "no-store", Vary: "Cookie" };
  try {
    const runtime = runtimeProvider();
    const params = request.nextUrl.searchParams;
    const context = {
      sessionToken: request.cookies.get(SESSION_COOKIE)?.value ?? null,
    };
    if (operation === "create") {
      if (
        request.headers.get("origin") !== runtime.origin ||
        request.headers.get("sec-fetch-site") === "cross-site"
      )
        throw new DomainError("AUTHORIZATION_ERROR");
      if (params.size) throw new DomainError("VALIDATION_ERROR");
      return NextResponse.json(
        {
          data: await runtime.api.createPost(context, await jsonBody(request)),
          error: null,
        },
        { status: 201, headers },
      );
    }
    if (
      [...params.keys()].some((key) => !["limit", "cursor"].includes(key)) ||
      params.getAll("limit").length > 1 ||
      params.getAll("cursor").length > 1 ||
      (params.has("limit") && !/^[1-9][0-9]?$/.test(params.get("limit")!))
    )
      throw new DomainError("VALIDATION_ERROR");
    const page = {
      ...(params.has("limit") ? { limit: Number(params.get("limit")) } : {}),
      ...(params.has("cursor") ? { cursor: params.get("cursor")! } : {}),
    };
    return NextResponse.json(
      { data: await runtime.api.getFeed(context, page), error: null },
      { headers },
    );
  } catch (error) {
    const mapped = mapHttpError(error);
    return NextResponse.json(mapped.body, { status: mapped.status, headers });
  }
}
