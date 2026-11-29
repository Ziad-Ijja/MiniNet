import { NextRequest } from "next/server";
import { handleFriendRoute } from "@/components/application-api/friend-http";
import { getAuthenticationRuntime } from "@/infrastructure/composition/auth-runtime";

export const runtime = "nodejs";
export const GET = (request: NextRequest) =>
  handleFriendRoute("list", request, getAuthenticationRuntime);
export const POST = (request: NextRequest) =>
  handleFriendRoute("add", request, getAuthenticationRuntime);
export const DELETE = (request: NextRequest) =>
  handleFriendRoute("remove", request, getAuthenticationRuntime);
