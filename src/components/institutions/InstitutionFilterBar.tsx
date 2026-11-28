"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ChevronDown,
  Globe,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Tag,
  X,
  GraduationCap,
} from "lucide-react";
import SearchableCountrySelect from "@/components/shared/SearchableCountrySelect";
import SearchableCitySelect from "@/components/shared/SearchableCitySelect";
import { COUNTRIES, getCountry, getCountryName } from "@/lib/geo";
import { CONTINENTS, continentOf } from "@/lib/continents";
import { INSTITUTION_TYPES, institutionTypeLabel } from "@/lib/institution-types";
import CountryFlag from "@/components/shared/CountryFlag";

/**
 * Filtres dynamiques de l'annuaire des établissements.
 *
 * Même gabarit que la barre des clubs (champs numérotés Pays → Ville → saisie
 * directe, puis pastilles de domaines), mais le filtrage est exécuté par l'API :
 * le catalogue mondial ne peut pas être chargé dans le navigateur. Chaque
 * changement réécrit l'URL, ce qui garde les filtres partageables et le bouton
 * Retour fonctionnel.
 */

interface Facets {
  total: number;
  countries: { code: string; name?: string | null; continent?: string | null; count: number }[];
  continents: { code: string; name?: string | null; count: number }[];
  cities: { name: string; country: string; count: number }[];
  types: { code: string; count: number }[];
  domains: { name: string; count: number }[];
  programs: { code: string; count: number }[];
}

interface Props {
  facets: Facets;
  total: number;
  /** Cities of the selected country (empty when no country is chosen). */
  cities: { name: string; count: number }[];
}

const PROGRAM_LEVELS = [
  { value: "licence", label: "Licence" },
  { value: "master", label: "Master" },
  { value: "ingenieur", label: "Ingénieur" },
  { value: "doctorat", label: "Doctorat" },
  { value: "bts", label: "BTS" },
];

export default function InstitutionFilterBar({ facets, total, cities }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();

  const current = useMemo(
    () => ({
      q: searchParams.get("q") ?? "",
      continent: searchParams.get("continent") ?? "",
      country: searchParams.get("country") ?? "",
      city: searchParams.get("city") ?? "",
      type: searchParams.get("type") ?? "",
      program: searchParams.get("program") ?? "",
      domain: searchParams.get("domain") ?? "",
      verified: searchParams.get("verified") === "1",
    }),
    [searchParams]
  );

  // Local copy so typing stays instant; the URL is updated after a short pause.
  const [term, setTerm] = useState(current.q);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setTerm(current.q);
  }, [current.q]);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

  const hasActiveFilters =
    Boolean(current.q || current.continent || current.country || current.city || current.type || current.program || current.domain) ||
    current.verified;

  function apply(mutate: (params: URLSearchParams) => void) {
    const params = new URLSearchParams(searchParams.toString());
    mutate(params);
    params.delete("page"); // any filter change resets pagination

    const query = params.toString();
    startTransition(() => {
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    });
  }

  function setParam(key: string, value: string | null) {
    apply((params) => {
      if (value) params.set(key, value);
      else params.delete(key);
    });
  }

  function handleCountryChange(code: string | null) {
    apply((params) => {
      if (code) params.set("country", code);
      else params.delete("country");

      // The selected city belongs to the previous country: drop it.
      params.delete("city");
    });
  }

  function handleContinentChange(code: string | null) {
    apply((params) => {
      if (code) params.set("continent", code);
      else params.delete("continent");

      // Country and city belong to the previous continent: drop them.
      params.delete("country");
      params.delete("city");
    });
  }

  function onTermChange(value: string) {
    setTerm(value);

    if (timer.current) clearTimeout(timer.current);

    timer.current = setTimeout(() => {
      if (value !== current.q) setParam("q", value.trim() || null);
    }, 350);
  }

  function handleReset() {
    setTerm("");
    startTransition(() => router.replace(pathname, { scroll: false }));
  }

  // Pays proposés : tous, ou restreints au continent sélectionné.
  const selectableCountries = useMemo(() => {
    const byCode = new Map<string, string>();

    for (const c of COUNTRIES) byCode.set(c.code, c.name);
    for (const c of facets.countries) {
      if (!byCode.has(c.code)) byCode.set(c.code, c.name ?? c.code);
    }

    const entries = [...byCode.entries()];

    if (!current.continent) {
      return entries.map(([code, name]) => ({ code, name }));
    }

    return entries
      .filter(([code]) => continentOf(code) === current.continent)
      .map(([code, name]) => ({ code, name }));
  }, [current.continent, facets.countries]);

  /**
   * Libellé d'un code *continent*.
   *
   * Ne jamais utiliser `continentName()` ici : les codes de continent
   * collisionnent avec des codes pays (« AF » = Afghanistan, « NA » = Namibie,
   * « SA » = Arabie saoudite, « AS » = Samoa américaines).
   */
  const continentLabel = (code: string) =>
    CONTINENTS.find((c) => c.code === code)?.name ?? code;

  const countryLabel = (code: string) =>
    getCountry(code)?.name ??
    facets.countries.find((c) => c.code === code)?.name ??
    getCountryName(code, code);

  // Mobile : les filtres occupent beaucoup de hauteur, on les replie par défaut.
  const [filtersOpen, setFiltersOpen] = useState(false);
  const activeFilterCount = [
    current.continent,
    current.country,
    current.city,
    current.type,
    current.program,
    current.domain,
    current.q,
    current.verified ? "verified" : "",
  ].filter(Boolean).length;

  return (
    <div className="space-y-6">
      {/* ─── FILTRES DYNAMIQUES LIÉS (PAYS → VILLE → ÉTABLISSEMENT) ────────── */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-4 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2 min-w-0">
            <SlidersHorizontal size={16} className="text-blue-600 shrink-0" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800 truncate">
              Filtres dynamiques des établissements
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleReset}
                className="text-xs font-semibold text-rose-600 hover:text-rose-700 flex items-center gap-1 transition-colors cursor-pointer"
              >
                <RotateCcw size={12} />
                <span className="hidden sm:inline">Réinitialiser</span>
              </button>
            )}

            {/* Repli des filtres, uniquement sur petit écran */}
            <button
              type="button"
              onClick={() => setFiltersOpen((open) => !open)}
              aria-expanded={filtersOpen}
              aria-controls="institution-filters"
              className="lg:hidden inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-slate-900 text-white text-[11px] font-bold cursor-pointer"
            >
              {filtersOpen ? "Masquer" : "Filtres"}
              {activeFilterCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-full bg-white/25 text-[10px] font-bold">
                  {activeFilterCount}
                </span>
              )}
              <ChevronDown
                size={12}
                className={`transition-transform ${filtersOpen ? "rotate-180" : ""}`}
              />
            </button>
          </div>
        </div>

        <div
          id="institution-filters"
          className={`${filtersOpen ? "space-y-4" : "hidden lg:block space-y-4"}`}
        >

        {/* Continent : restreint la liste des pays ET les résultats */}
        <div className="flex flex-wrap items-center gap-1.5 pb-1">
          <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1 mr-1">
            <Globe size={11} className="text-blue-600" /> Continent :
          </span>
          <button
            type="button"
            onClick={() => handleContinentChange(null)}
            className={`px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              !current.continent
                ? "bg-slate-900 text-white shadow-2xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            Tous
          </button>
          {facets.continents.map((continent) => (
            <button
              key={continent.code}
              type="button"
              onClick={() =>
                handleContinentChange(current.continent === continent.code ? null : continent.code)
              }
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                current.continent === continent.code
                  ? "bg-blue-600 text-white shadow-2xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {continent.name ?? CONTINENTS.find((c) => c.code === continent.code)?.name ?? continent.code}
              <span className="opacity-60"> ({continent.count.toLocaleString("fr-FR")})</span>
            </button>
          ))}
        </div>

        {/* The 3 Linked Fields Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {/* CHAMP 1 : PAYS (avec autocomplétion instantanée) */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Globe size={13} className="text-blue-600" />
              <span>1. Pays</span>
            </label>
            <SearchableCountrySelect
              value={current.country || null}
              onChange={handleCountryChange}
              allowAll={true}
              allLabel={
                current.continent
                  ? `Pays d'${continentLabel(current.continent)} (${selectableCountries.length})`
                  : `Tous les pays et territoires (${selectableCountries.length})`
              }
              countries={selectableCountries}
              placeholder="Sélectionner ou chercher un pays..."
            />
          </div>

          {/* CHAMP 2 : VILLE (chargée dynamiquement selon le pays / continent) */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <MapPin size={13} className="text-emerald-600" />
              <span>
                2. Ville{" "}
                {current.country ? (
                  <>
                    (<CountryFlag
                      code={current.country}
                      className="w-[15px] h-[11px] align-[-1px]"
                    />{" "}
                    {countryLabel(current.country)})
                  </>
                ) : current.continent ? (
                  `(${continentLabel(current.continent)})`
                ) : (
                  ""
                )}
              </span>
            </label>
            <SearchableCitySelect
              value={current.city || null}
              onChange={(city) => setParam("city", city)}
              cities={cities}
              allLabel={
                current.country
                  ? `Toutes les villes de ${countryLabel(current.country)}`
                  : current.continent
                    ? `Toutes les villes — ${continentLabel(current.continent)}`
                    : "Toutes les villes"
              }
            />
          </div>

          {/* CHAMP 3 : RECHERCHE ÉTABLISSEMENT (saisie directe en temps réel) */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Search size={13} className="text-[#B45F2C]" />
              <span>3. Établissement (Saisie directe)</span>
            </label>
            <div className="relative">
              <Search
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                type="text"
                value={term}
                onChange={(e) => onTermChange(e.target.value)}
                placeholder="Ex: Université, Informatique, Harvard..."
                className="w-full h-10 pl-9 pr-8 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-900 placeholder:text-slate-400 hover:border-orange-300 focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-orange-500 transition-all shadow-2xs"
              />
              {term && (
                <button
                  type="button"
                  onClick={() => onTermChange("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Domaines */}
        {facets.domains.length > 0 && (
          <div className="pt-2 border-t border-slate-100 flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1 mr-1">
              <Tag size={11} className="text-indigo-600" /> Domaines :
            </span>
            <button
              type="button"
              onClick={() => setParam("domain", null)}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                !current.domain
                  ? "bg-slate-900 text-white shadow-2xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Tous les établissements
            </button>
            {facets.domains.slice(0, 12).map((domain) => (
              <button
                key={domain.name}
                type="button"
                onClick={() => setParam("domain", current.domain === domain.name ? null : domain.name)}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  current.domain === domain.name
                    ? "bg-blue-600 text-white shadow-2xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {domain.name}
              </button>
            ))}
          </div>
        )}

        {/* Niveaux de diplôme + affinage */}
        <div className="pt-2 border-t border-slate-100 flex items-center gap-2 flex-wrap">
          <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1 mr-1">
            <GraduationCap size={11} className="text-blue-600" /> Niveau :
          </span>
          {PROGRAM_LEVELS.map((program) => {
            const active = current.program === program.value;
            const count = facets.programs.find((p) => p.code === program.value)?.count ?? 0;
            const unavailable = count === 0 && !active;

            return (
              <button
                key={program.value}
                type="button"
                disabled={unavailable}
                title={
                  unavailable
                    ? "Aucune fiche renseignée pour ce niveau (les filières ne viennent pas du registre ROR)"
                    : `${count} établissement(s)`
                }
                onClick={() => setParam("program", active ? null : program.value)}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                  active
                    ? "bg-blue-600 text-white shadow-2xs cursor-pointer"
                    : unavailable
                    ? "bg-slate-50 text-slate-300 cursor-not-allowed"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200 cursor-pointer"
                }`}
              >
                {program.label}
                {count > 0 && <span className="opacity-60"> ({count})</span>}
              </button>
            );
          })}

          <span className="w-px h-5 bg-slate-200 mx-1" />

          <select
            value={current.type}
            onChange={(e) => setParam("type", e.target.value || null)}
            className="h-7 px-2 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-slate-600 hover:border-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-100 cursor-pointer"
            aria-label="Type d'établissement"
          >
            <option value="">Tous les types</option>
            {INSTITUTION_TYPES.map((type) => {
              const count = facets.types.find((t) => t.code === type.value)?.count ?? 0;

              return (
                <option key={type.value} value={type.value}>
                  {type.label}
                  {count > 0 ? ` (${count})` : ""}
                </option>
              );
            })}
          </select>

          <button
            type="button"
            onClick={() => setParam("verified", current.verified ? null : "1")}
            className={`px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              current.verified
                ? "bg-emerald-600 text-white shadow-2xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            ✓ Vérifiés
          </button>
        </div>
        </div>
      </div>

      {/* ─── COMPTEUR EN DIRECT ────────────────────────────────────────────── */}
      <div className="flex items-center justify-between text-xs text-slate-500 px-1">
        <div className="flex items-center gap-2 flex-wrap">
          <span>
            {pending ? (
              <span className="text-blue-600 font-semibold">Recherche…</span>
            ) : (
              <>
                <strong className="text-slate-900 font-extrabold text-sm">
                  {total.toLocaleString("fr-FR")}
                </strong>{" "}
                établissement(s)
              </>
            )}
          </span>

          {current.continent && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-violet-50 text-violet-700 font-semibold border border-violet-200">
              <Globe size={11} />
              <span>{continentLabel(current.continent)}</span>
            </span>
          )}

          {current.country && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 font-semibold border border-blue-200">
              <CountryFlag code={current.country} className="w-[15px] h-[11px]" />
              <span>{countryLabel(current.country)}</span>
            </span>
          )}

          {current.city && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
              <MapPin size={11} />
              <span>{current.city}</span>
            </span>
          )}

          {current.q && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-50 text-[#B45F2C] font-semibold border border-orange-200">
              <span>&quot;{current.q}&quot;</span>
            </span>
          )}

          {current.domain && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-semibold border border-indigo-200">
              <span>{current.domain}</span>
            </span>
          )}

          {current.program && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-cyan-50 text-cyan-700 font-semibold border border-cyan-200">
              <span>{PROGRAM_LEVELS.find((p) => p.value === current.program)?.label ?? current.program}</span>
            </span>
          )}

          {current.type && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold border border-slate-200">
              <span>{institutionTypeLabel(current.type) ?? current.type}</span>
            </span>
          )}

          {current.verified && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
              <span>Vérifiés</span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
