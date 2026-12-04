import { NextRequest } from "next/server";
import { forwardToApi } from "@/lib/api/proxy";

/**
 * Application du nouveau mot de passe. Route explicite pour la même raison que
 * `/api/auth/forgot-password`.
 */

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  return forwardToApi(request, ["auth", "reset-password"]);
}
