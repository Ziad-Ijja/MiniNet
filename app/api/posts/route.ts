import { NextRequest } from "next/server";
import { handlePostRoute } from "@/components/application-api/post-http";
import { getAuthenticationRuntime } from "@/infrastructure/composition/auth-runtime";

export const runtime = "nodejs";
export const POST = (request: NextRequest) =>
  handlePostRoute("create", request, getAuthenticationRuntime);
