import { NextRequest } from "next/server";
import { handleMessageRoute } from "@/components/application-api/message-http";
import { getAuthenticationRuntime } from "@/infrastructure/composition/auth-runtime";

export const runtime = "nodejs";
// With recipientId: resolve the caller's pair. Without: list the caller's conversations.
export const GET = (request: NextRequest) =>
  handleMessageRoute(
    request.nextUrl.searchParams.has("recipientId") ? "resolve" : "list",
    request,
    getAuthenticationRuntime,
  );
