import type { MetadataRoute } from "next";
import { institutionsApi, clubsApi } from "@/lib/api/endpoints";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://goulcommunity.vercel.app";

// Régénéré toutes les heures : les fiches et les clubs bougent peu.
export const revalidate = 3600;

/**
 * Plan du site.
 *
 * On n'expose pas les 30 911 fiches d'un coup : un plan de 30 000 URL ralentit
 * son propre chargement et dilue la valeur des pages. On met en avant les pages
 * structurantes, les clubs et le blog ; les fiches d'établissement sont
 * découvertes par le maillage interne.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/etablissements`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/clubs`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/blog`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/recherche`, lastModified: now, changeFrequency: "weekly", priority: 0.6 },
    { url: `${SITE_URL}/mentions-legales`, lastModified: now, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE_URL}/conditions-utilisation`, lastModified: now, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE_URL}/confidentialite`, lastModified: now, changeFrequency: "yearly", priority: 0.2 },
  ];

  const dynamicRoutes: MetadataRoute.Sitemap = [];

  try {
    const clubs = await clubsApi.list({ per_page: 200 } as never);
    for (const club of clubs.clubs ?? []) {
      dynamicRoutes.push({
        url: `${SITE_URL}/clubs/${club.slug}`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.6,
      });
    }
  } catch {
    /* annuaire indisponible : on sert au moins les pages fixes */
  }

  try {
    const institutions = await institutionsApi.list({ country: "TG", per_page: 100 } as never);
    for (const institution of institutions.institutions ?? []) {
      dynamicRoutes.push({
        url: `${SITE_URL}/etablissements/${institution.slug}`,
        lastModified: now,
        changeFrequency: "monthly",
        priority: 0.7,
      });
    }
  } catch {
    /* idem */
  }

  return [...staticRoutes, ...dynamicRoutes];
}
