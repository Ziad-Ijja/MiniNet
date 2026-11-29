import { NextRequest } from "next/server";
import { handleMessageRoute } from "@/components/application-api/message-http";
import { getAuthenticationRuntime } from "@/infrastructure/composition/auth-runtime";

export const runtime = "nodejs";
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ conversationId: string }> },
) {
  return handleMessageRoute(
    "history",
    request,
    getAuthenticationRuntime,
    (await context.params).conversationId,
  );
}
