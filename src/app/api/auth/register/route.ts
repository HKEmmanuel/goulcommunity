import { NextRequest } from "next/server";
import { forwardToApi } from "@/lib/api/proxy";

/**
 * Registration endpoint.
 *
 * Declared explicitly because `/api/auth/*` would otherwise be routed to the
 * NextAuth handler. Registration itself is performed by Laravel.
 */

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  return forwardToApi(request, ["auth", "register"]);
}
