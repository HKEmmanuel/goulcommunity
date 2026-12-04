import { Suspense } from "react";
import Link from "next/link";
import { Globe, ChevronLeft, ChevronRight } from "lucide-react";
import { institutionsApi } from "@/lib/api/endpoints";
import InstitutionCard from "@/components/institutions/InstitutionCard";
import InstitutionFilterBar from "@/components/institutions/InstitutionFilterBar";
import SearchBar from "@/components/shared/SearchBar";
import NearbyBanner from "@/components/shared/NearbyBanner";
import { detectCountry, detectedCountryName } from "@/lib/geo-detect";
import type { Institution } from "@/lib/api/types";

interface PageProps {
  searchParams: Promise<{
    q?: string;
    continent?: string;
    country?: string;
    city?: string;
    category?: string;
    type?: string;
    program?: string;
    domain?: string;
    verified?: string;
    page?: string;
  }>;
}

export const metadata = {
  title: "Annuaire mondial des établissements | GOULCOMMUNITY",
  description:
    "Explorez plus de 32 000 universités, grandes écoles et instituts d'enseignement supérieur, par pays, ville, domaine et niveau de diplôme.",
};

const PER_PAGE = 24;

function buildQuery(
  base: Record<string, string | undefined>,
  overrides: Record<string, string | undefined>
): string {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries({ ...base, ...overrides })) {
    if (value !== undefined && value !== "") params.set(key, value);
  }

  const query = params.toString();

  return query ? `?${query}` : "";
}

export default async function EtablissementsPage({ searchParams }: PageProps) {
  const params = await searchParams;

  const q = (params.q ?? "").trim();
  const continent = (params.continent ?? "").trim();
  const country = (params.country ?? "").trim();
  const city = (params.city ?? "").trim();
  const category = (params.category ?? "").trim();
  const type = (params.type ?? "").trim();
  const program = (params.program ?? "").trim();
  const domain = (params.domain ?? "").trim();
  const verified = params.verified === "1";
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);

  // Pays du visiteur, suggéré uniquement quand aucun filtre n'est posé : on ne
  // masque jamais le catalogue mondial sans que l'utilisateur l'ait demandé.
  const hasFilter = Boolean(q || continent || country || city || category || type || program || domain || verified);
  const detectedCountry = hasFilter ? null : await detectCountry();

  const [list, facets, countryCities] = await Promise.all([
    institutionsApi
      .list({
        q,
        continent,
        country,
        city,
        category,
        type,
        program,
        domain,
        verified: verified ? 1 : undefined,
        page,
        per_page: PER_PAGE,
        sort: "name",
      })
      .catch(() => ({ institutions: [] as Institution[], total: 0, page: 1, perPage: PER_PAGE })),
    institutionsApi.facets(),
    // Cities of the selected scope: a global top-N would miss them, and a city
    // without institution must never be offered.
    country
      ? institutionsApi.cities({ country }).catch(() => ({ scope: country, country, continent: null, cities: [] }))
      : continent
        ? institutionsApi
            .cities({ continent })
            .catch(() => ({ scope: continent, country: null, continent, cities: [] }))
        : Promise.resolve({ scope: "ALL", country: null, continent: null, cities: [] }),
  ]);

  const total = list.total;
  const lastPage = Math.max(1, Math.ceil(total / PER_PAGE));
  const current = Math.min(page, lastPage);

  const baseParams = {
    q: q || undefined,
    continent: continent || undefined,
    country: country || undefined,
    city: city || undefined,
    category: category || undefined,
    type: type || undefined,
    program: program || undefined,
    domain: domain || undefined,
    verified: verified ? "1" : undefined,
  };

  return (
    <div className="bg-[#f8fafc] min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold border border-blue-200">
            <Globe size={14} />
            <span>Annuaire universitaire mondial &amp; grandes écoles</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Établissements d&apos;enseignement supérieur
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 max-w-2xl leading-relaxed">
            {facets.total > 0 ? (
              <>
                <strong>{facets.total.toLocaleString("fr-FR")}</strong> établissements référencés dans{" "}
                <strong>{facets.countries.length}</strong> pays et territoires.
                Filtrez par pays, ville, type, domaine ou niveau de diplôme.
              </>
            ) : (
              <>Consultez les fiches des universités, grandes écoles et instituts référencés.</>
            )}
          </p>
        </div>

        {/* Recherche générale : même barre que la page d'accueil, mais reste sur
            l'annuaire en conservant les filtres déjà choisis. */}
        <div className="max-w-2xl">
          <SearchBar
            key={q}
            variant="hero"
            targetPath="/etablissements"
            defaultValue={q}
            placeholder="Rechercher un établissement, un sigle, une ville…"
          />
        </div>

        {detectedCountry && (
          <NearbyBanner
            countryCode={detectedCountry}
            countryName={
              facets.countries.find((item) => item.code === detectedCountry)?.name ??
              detectedCountryName(detectedCountry)
            }
            count={
              facets.countries.find((item) => item.code === detectedCountry)?.count ?? null
            }
            noun="établissements"
            href={`/etablissements?country=${detectedCountry}`}
          />
        )}

        <Suspense fallback={<div className="h-40 rounded-2xl bg-slate-100 animate-pulse" />}>
          <InstitutionFilterBar facets={facets} total={total} cities={countryCities.cities} />
        </Suspense>

        {list.institutions.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center space-y-2">
            <p className="font-bold text-slate-800">Aucun établissement ne correspond à ces critères.</p>
            <p className="text-sm text-slate-500">
              Essayez un autre pays, une autre ville, ou un terme plus général.
            </p>
            <Link href="/etablissements" className="inline-block text-sm font-semibold text-blue-600 hover:underline pt-2">
              Réinitialiser les filtres
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {list.institutions.map((institution) => (
                <InstitutionCard
                  key={institution.id}
                  institution={{
                    ...institution,
                    country: institution.country ?? "",
                    _count: { clubs: institution.clubsCount ?? 0 },
                  }}
                  activeDomain={domain || null}
                  activeProgram={program || null}
                />
              ))}
            </div>

            {lastPage > 1 && (
              <nav
                aria-label="Pagination des établissements"
                className="flex flex-wrap items-center justify-center gap-2 pt-2"
              >
                {current > 1 && (
                  <Link
                    href={`/etablissements${buildQuery(baseParams, { page: String(current - 1) })}`}
                    className="inline-flex items-center gap-1 h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 hover:bg-slate-50"
                  >
                    <ChevronLeft size={15} />
                    Précédent
                  </Link>
                )}

                <span className="text-sm text-slate-600 px-2">
                  Page <strong>{current}</strong> sur <strong>{lastPage}</strong>
                </span>

                {current < lastPage && (
                  <Link
                    href={`/etablissements${buildQuery(baseParams, { page: String(current + 1) })}`}
                    className="inline-flex items-center gap-1 h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 hover:bg-slate-50"
                  >
                    Suivant
                    <ChevronRight size={15} />
                  </Link>
                )}
              </nav>
            )}
          </>
        )}
      </div>
    </div>
  );
}
