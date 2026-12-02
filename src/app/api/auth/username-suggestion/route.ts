import { NextRequest } from "next/server";
import { forwardToApi } from "@/lib/api/proxy";

/**
 * Disponibilité d'un nom d'utilisateur.
 *
 * Déclarée explicitement, comme `/api/auth/register` : sans ce fichier, la requête
 * tombe dans le gestionnaire NextAuth (`/api/auth/*`), qui répond une erreur — que
 * l'interface interprétait comme « nom déjà pris ».
 */

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return forwardToApi(request, ["auth", "username-suggestion"]);
}
