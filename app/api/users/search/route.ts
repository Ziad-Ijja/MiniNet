import { NextRequest } from "next/server";
import { handleFriendRoute } from "@/components/application-api/friend-http";
import { getAuthenticationRuntime } from "@/infrastructure/composition/auth-runtime";

export const runtime = "nodejs";
export const GET = (request: NextRequest) =>
  handleFriendRoute("search", request, getAuthenticationRuntime);
