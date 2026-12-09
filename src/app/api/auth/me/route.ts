import { NextRequest } from "next/server";
import { forwardToApi } from "@/lib/api/proxy";

/**
 * Route explicite : `/api/auth/*` est capturé par NextAuth, qui ne connaît pas
 * la suppression de compte.
 */

export const dynamic = "force-dynamic";

export async function DELETE(request: NextRequest) {
  return forwardToApi(request, ["auth", "me"]);
}

export async function GET(request: NextRequest) {
  return forwardToApi(request, ["auth", "me"]);
}
