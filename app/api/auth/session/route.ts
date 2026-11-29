import type { NextRequest } from "next/server";
import { handleAuthenticationRoute } from "@/components/application-api/auth-http";
import { getAuthenticationRuntime } from "@/infrastructure/composition/auth-runtime";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: NextRequest) {
  return handleAuthenticationRoute(
    "session",
    request,
    getAuthenticationRuntime,
  );
}
