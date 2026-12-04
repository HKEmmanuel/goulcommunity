import { Suspense } from "react";
import { Users } from "lucide-react";
import { categoriesApi, clubsApi } from "@/lib/api/endpoints";
import NearbyBanner from "@/components/shared/NearbyBanner";
import { detectCountry, detectedCountryName } from "@/lib/geo-detect";
import ClubDirectory from "@/components/clubs/ClubDirectory";

interface PageProps {
  searchParams: Promise<{ q?: string; continent?: string; country?: string; city?: string; category?: string }>;
}

export const metadata = {
  title: "Clubs & Associations Étudiantes | GOULCOMMUNITY",
  description: "Découvrez tous les clubs universitaires et associations étudiantes par pays, ville et domaine.",
};

export default async function ClubsPage({ searchParams }: PageProps) {
  const params = await searchParams;

  // Pays du visiteur : proposé uniquement quand aucun filtre n'est posé.
  const hasFilter = Boolean(params.q || params.continent || params.country || params.city || params.category);
  const detectedCountry = hasFilter ? null : await detectCountry();

  const [{ clubs }, { categories }] = await Promise.all([
    clubsApi.list({ sort: "subscribers", per_page: 100 }),
    categoriesApi.list("CLUB"),
  ]);

  const countriesInDb = Array.from(
    new Set(
      clubs
        .map((c) => c.country)
        .filter(Boolean) as string[]
    )
  ).sort();

  const citiesInDb = Array.from(
    new Set(
      clubs
        .map((c) => c.city)
        .filter(Boolean) as string[]
    )
  ).sort();

  return (
    <div className="bg-[#f8fafc] min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Header Title */}
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold border border-blue-200">
            <Users size={14} />
            <span>Vie Associative &amp; Communautés Étudiantes</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Clubs &amp; Associations Universitaires
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 max-w-2xl leading-relaxed">
            Rejoignez des communautés d&apos;étudiants passionnés. Explorez par pays, par ville ou par domaine, et abonnez-vous aux clubs pour ne manquer aucune activité ni opportunité.
          </p>
        </div>

        {detectedCountry && (
          <NearbyBanner
            countryCode={detectedCountry}
            countryName={detectedCountryName(detectedCountry)}
            count={clubs.filter((club) => club.country === detectedCountry).length}
            noun="clubs"
            href={`/clubs?country=${detectedCountry}`}
          />
        )}

        {/* Dynamic 3-Field Filter & Live Club Directory */}
        <Suspense fallback={<div className="h-48 rounded-3xl bg-slate-100 animate-pulse" />}>
          <ClubDirectory
            initialClubs={clubs as any}
            countriesInDb={countriesInDb}
            citiesInDb={citiesInDb}
            categories={categories}
            initialFilters={params}
          />
        </Suspense>

      </div>
    </div>
  );
}
