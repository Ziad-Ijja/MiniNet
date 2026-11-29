import { NextRequest } from "next/server";
import { handleMessageRoute } from "@/components/application-api/message-http";
import { getAuthenticationRuntime } from "@/infrastructure/composition/auth-runtime";

export const runtime = "nodejs";
export const POST = (request: NextRequest) =>
  handleMessageRoute("send", request, getAuthenticationRuntime);
