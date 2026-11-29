import type { NextRequest } from "next/server";
import { handleAuthenticationRoute } from "@/components/application-api/auth-http";
import { getAuthenticationRuntime } from "@/infrastructure/composition/auth-runtime";

export const runtime = "nodejs";
export async function POST(request: NextRequest) {
  return handleAuthenticationRoute(
    "register",
    request,
    getAuthenticationRuntime,
  );
}
