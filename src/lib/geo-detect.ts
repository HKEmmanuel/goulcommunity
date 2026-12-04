import { headers } from "next/headers";
import { getCountryName } from "@/lib/geo";

/**
 * Détection du pays du visiteur, sans sa permission.
 *
 * Deux sources, dans cet ordre :
 *  1. l'en-tête `x-vercel-ip-country`, fourni par Vercel à chaque requête
 *     (géolocalisation IP, aucune autorisation demandée) ;
 *  2. à défaut, la langue déclarée par le navigateur (`fr-TG` → TG).
 *
 * On ne demande pas la position GPS : une autorisation refusée ou ignorée
 * laisserait la page sans repère, alors que le pays suffit largement à un
 * catalogue organisé par pays.
 */
export async function detectCountry(): Promise<string | null> {
  const requestHeaders = await headers();

  const ipCountry = requestHeaders.get("x-vercel-ip-country");

  if (ipCountry && /^[A-Z]{2}$/.test(ipCountry) && ipCountry !== "XX") {
    return ipCountry;
  }

  const acceptLanguage = requestHeaders.get("accept-language") ?? "";
  const match = acceptLanguage.match(/[a-z]{2}-([A-Z]{2})/);

  return match ? match[1] : null;
}

/** Nom français d'un pays, avec repli sur le code. */
export function detectedCountryName(code: string): string {
  return getCountryName(code, code);
}
