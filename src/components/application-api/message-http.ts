import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { DomainError } from "@/architecture/errors/domain-error";
import { jsonBody, SESSION_COOKIE } from "./auth-http";
import { mapHttpError } from "./http-error-mapper";
import type { HttpRequests } from "./ports";

const sendBody = z
  .object({ recipientId: z.string(), content: z.string() })
  .strict();
export async function handleMessageRoute(
  operation: "send" | "resolve" | "history" | "list",
  request: NextRequest,
  runtimeProvider: () => { api: HttpRequests; origin: string },
  conversationId?: string,
) {
  const headers = { "Cache-Control": "no-store", Vary: "Cookie" };
  try {
    const runtime = runtimeProvider();
    const params = request.nextUrl.searchParams;
    const context = {
      sessionToken: request.cookies.get(SESSION_COOKIE)?.value ?? null,
    };
    let data;
    if (operation === "send") {
      if (
        request.headers.get("origin") !== runtime.origin ||
        request.headers.get("sec-fetch-site") === "cross-site"
      )
        throw new DomainError("AUTHORIZATION_ERROR");
      if (params.size) throw new DomainError("VALIDATION_ERROR");
      const parsed = sendBody.safeParse(await jsonBody(request));
      if (!parsed.success) throw new DomainError("VALIDATION_ERROR");
      data = await runtime.api.sendMessage(context, parsed.data.recipientId, {
        content: parsed.data.content,
      });
    } else if (operation === "resolve") {
      if (params.size !== 1 || !params.has("recipientId"))
        throw new DomainError("VALIDATION_ERROR");
      data = await runtime.api.getConversation(
        context,
        params.get("recipientId")!,
      );
    } else {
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
      data =
        operation === "list"
          ? await runtime.api.listConversations(context, page)
          : await runtime.api.getMessages(context, conversationId!, page);
    }
    return NextResponse.json(
      { data, error: null },
      { status: operation === "send" ? 201 : 200, headers },
    );
  } catch (error) {
    const mapped = mapHttpError(error);
    return NextResponse.json(mapped.body, { status: mapped.status, headers });
  }
}
