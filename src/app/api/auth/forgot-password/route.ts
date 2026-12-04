import { NextRequest } from "next/server";
import { forwardToApi } from "@/lib/api/proxy";

/**
 * Demande de réinitialisation.
 *
 * Route explicite, comme `/api/auth/register` : sans elle, la requête serait
 * capturée par le gestionnaire NextAuth.
 */

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  return forwardToApi(request, ["auth", "forgot-password"]);
}
