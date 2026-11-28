import { NextResponse } from "next/server";
import { API_BASE_URL } from "@/lib/api/config";

/**
 * Configuration publique du client.
 *
 * Le navigateur a besoin de l'URL de l'API pour téléverser **directement** les
 * fichiers volumineux : le proxy BFF est un fonction serverless qui refuse les
 * corps supérieurs à ~4,5 Mo (limite Vercel), ce qui bloquait les vidéos.
 *
 * Aucun secret n'est exposé ici : uniquement l'URL publique de l'API.
 */
export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json({ apiBaseUrl: API_BASE_URL });
}
