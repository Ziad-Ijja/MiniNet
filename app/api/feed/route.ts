import { NextRequest } from "next/server";
import { handlePostRoute } from "@/components/application-api/post-http";
import { getAuthenticationRuntime } from "@/infrastructure/composition/auth-runtime";

export const runtime = "nodejs";
export const GET = (request: NextRequest) =>
  handlePostRoute("feed", request, getAuthenticationRuntime);
