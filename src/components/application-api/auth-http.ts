import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { DomainError } from "@/architecture/errors/domain-error";
import type { SessionGrant } from "@/architecture/contracts/internal";
import { toPublicUserDto } from "./dto";
import { mapHttpError } from "./http-error-mapper";
import type { AuthenticationRequests, RequestContext } from "./ports";

export const SESSION_COOKIE = "mininet_session";
export interface AuthenticationRuntime {
  readonly api: AuthenticationRequests;
  readonly origin: string;
  readonly secureCookies: boolean;
}

export async function readSessionContext(): Promise<RequestContext> {
  return { sessionToken: (await cookies()).get(SESSION_COOKIE)?.value ?? null };
}

function cookieOptions(runtime: AuthenticationRuntime) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: runtime.secureCookies,
  };
}

function setSession(
  response: NextResponse,
  runtime: AuthenticationRuntime,
  grant: SessionGrant,
) {
  response.cookies.set(SESSION_COOKIE, grant.rawToken, {
    ...cookieOptions(runtime),
    expires: grant.expiresAt,
    maxAge: Math.max(
      0,
      Math.floor((grant.expiresAt.getTime() - Date.now()) / 1000),
    ),
  });
}

function clearSession(response: NextResponse, runtime: AuthenticationRuntime) {
  response.cookies.set(SESSION_COOKIE, "", {
    ...cookieOptions(runtime),
    expires: new Date(0),
    maxAge: 0,
  });
}

// Bounded UTF-8 input; reject unsupported media types and oversized bodies before
// parsing. Errors contain no input or credentials.
export async function jsonBody(request: Request) {
  if (
    request.headers
      .get("content-type")
      ?.split(";", 1)[0]
      .trim()
      .toLowerCase() !== "application/json"
  )
    throw new DomainError("VALIDATION_ERROR");
  if (!request.body) throw new DomainError("VALIDATION_ERROR");
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let text = "";
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 16384) {
        await reader.cancel();
        throw new DomainError("VALIDATION_ERROR");
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
    return JSON.parse(text) as unknown;
  } catch {
    throw new DomainError("VALIDATION_ERROR");
  } finally {
    reader.releaseLock();
  }
}

export async function handleAuthenticationRoute(
  operation: "register" | "login" | "logout" | "session",
  request: NextRequest,
  runtimeProvider: () => AuthenticationRuntime,
): Promise<NextResponse> {
  let runtime: AuthenticationRuntime | undefined;
  try {
    runtime = runtimeProvider();
    if (request.nextUrl.searchParams.size)
      throw new DomainError("VALIDATION_ERROR");
    if (
      operation !== "session" &&
      (request.headers.get("origin") !== runtime.origin ||
        request.headers.get("sec-fetch-site") === "cross-site")
    ) {
      throw new DomainError("AUTHORIZATION_ERROR");
    }
    const context = {
      sessionToken: request.cookies.get(SESSION_COOKIE)?.value ?? null,
    };
    let response: NextResponse;
    if (operation === "register") {
      response = NextResponse.json(
        {
          data: await runtime.api.register(await jsonBody(request)),
          error: null,
        },
        { status: 201 },
      );
    } else if (operation === "login") {
      const grant = await runtime.api.authenticate(await jsonBody(request));
      response = NextResponse.json({
        data: toPublicUserDto(grant.user),
        error: null,
      });
      setSession(response, runtime, grant);
    } else if (operation === "logout") {
      if (request.body) {
        if (
          !z
            .object({})
            .strict()
            .safeParse(await jsonBody(request)).success
        )
          throw new DomainError("VALIDATION_ERROR");
      }
      await runtime.api.logout(context);
      response = new NextResponse(null, { status: 204 });
      clearSession(response, runtime);
    } else {
      const actor = await runtime.api.requireIdentity(context);
      response = NextResponse.json({
        data: toPublicUserDto(actor.user),
        error: null,
      });
    }
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("Vary", "Cookie");
    return response;
  } catch (error) {
    const mapped = mapHttpError(error);
    const response = NextResponse.json(mapped.body, {
      status: mapped.status,
      headers: { "Cache-Control": "no-store", Vary: "Cookie" },
    });
    if (operation === "session" && mapped.status === 401 && runtime)
      clearSession(response, runtime);
    return response;
  }
}
