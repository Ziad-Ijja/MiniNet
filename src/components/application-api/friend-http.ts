import { NextRequest, NextResponse } from "next/server";
import { DomainError } from "@/architecture/errors/domain-error";
import { jsonBody, SESSION_COOKIE } from "./auth-http";
import { mapHttpError } from "./http-error-mapper";
import type { FriendRequests } from "./ports";

interface FriendRuntime {
  readonly api: FriendRequests;
  readonly origin: string;
}

export async function handleFriendRoute(
  operation: "search" | "list" | "add" | "remove",
  request: NextRequest,
  runtimeProvider: () => FriendRuntime,
) {
  const headers = { "Cache-Control": "no-store", Vary: "Cookie" };
  try {
    const runtime = runtimeProvider();
    const params = request.nextUrl.searchParams;
    const mutation = operation === "add" || operation === "remove";
    if (
      mutation &&
      (request.headers.get("origin") !== runtime.origin ||
        request.headers.get("sec-fetch-site") === "cross-site")
    )
      throw new DomainError("AUTHORIZATION_ERROR");
    if (operation === "search") {
      if (params.size !== 1 || !params.has("q"))
        throw new DomainError("VALIDATION_ERROR");
    } else if (params.size) throw new DomainError("VALIDATION_ERROR");
    const context = {
      sessionToken: request.cookies.get(SESSION_COOKIE)?.value ?? null,
    };
    if (operation === "search")
      return NextResponse.json(
        {
          data: await runtime.api.searchUsers(context, params.get("q")!),
          error: null,
        },
        { headers },
      );
    if (operation === "list")
      return NextResponse.json(
        { data: await runtime.api.getFriends(context), error: null },
        { headers },
      );
    await runtime.api[operation === "add" ? "addFriend" : "removeFriend"](
      context,
      await jsonBody(request),
    );
    return new NextResponse(null, { status: 204, headers });
  } catch (error) {
    const mapped = mapHttpError(error);
    return NextResponse.json(mapped.body, { status: mapped.status, headers });
  }
}
