"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ChevronDown,
  Users,
  Globe,
  MapPin,
  Search,
  X,
  Tag,
  SlidersHorizontal,
  RotateCcw,
} from "lucide-react";
import ClubCard from "@/components/clubs/ClubCard";
import SearchableCountrySelect from "@/components/shared/SearchableCountrySelect";
import { getCountryName, getCitiesForCountry, COUNTRIES } from "@/lib/geo";
import { CONTINENTS, continentOf } from "@/lib/continents";
import CountryFlag from "@/components/shared/CountryFlag";

interface ClubItem {
  id: string;
  name: string;
  slug: string;
  logo?: string | null;
  description?: string | null;
  isOfficial: boolean;
  verificationStatus: string;
  subscriberCount: number;
  country?: string | null;
  city?: string | null;
  categoryId?: string | null;
  category?: { id: string; name: string; color?: string | null } | null;
  institution?: { name: string; slug: string; city?: string | null; country?: string | null } | null;
}

interface ClubDirectoryProps {
  initialClubs: ClubItem[];
  countriesInDb: string[];
  citiesInDb: string[];
  categories: { id: string; name: string }[];
  initialFilters?: {
    q?: string;
    continent?: string;
    country?: string;
    city?: string;
    category?: string;
  };
}

// Normalize text for accent-insensitive search
function normalizeText(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export default function ClubDirectory({
  initialClubs,
  countriesInDb,
  citiesInDb,
  categories,
  initialFilters = {},
}: ClubDirectoryProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // 1. Filter States
  const [selectedContinent, setSelectedContinent] = useState<string | null>(
    searchParams.get("continent") || initialFilters.continent || null
  );
  const [selectedCountry, setSelectedCountry] = useState<string | null>(
    searchParams.get("country") || initialFilters.country || null
  );
  const [selectedCity, setSelectedCity] = useState<string>(
    searchParams.get("city") || initialFilters.city || "ALL"
  );
  const [searchQuery, setSearchQuery] = useState<string>(
    searchParams.get("q") || initialFilters.q || ""
  );
  const [selectedCategory, setSelectedCategory] = useState<string | null>(
    searchParams.get("category") || initialFilters.category || null
  );

  // Sync state to URL in background without full page reload
  useEffect(() => {
    const params = new URLSearchParams();
    if (selectedContinent) params.set("continent", selectedContinent);
    if (selectedCountry) params.set("country", selectedCountry);
    if (selectedCity && selectedCity !== "ALL") params.set("city", selectedCity);
    if (searchQuery.trim()) params.set("q", searchQuery.trim());
    if (selectedCategory) params.set("category", selectedCategory);

    const queryString = params.toString();
    const targetUrl = queryString ? `/clubs?${queryString}` : "/clubs";
    window.history.replaceState(null, "", targetUrl);
  }, [selectedContinent, selectedCountry, selectedCity, searchQuery, selectedCategory]);

  // Clubs per continent, for the chip counters.
  const continentCounts = useMemo(() => {
    const counts: Record<string, number> = {};

    for (const club of initialClubs) {
      const continent = continentOf(club.country || club.institution?.country || null);
      if (continent) counts[continent] = (counts[continent] ?? 0) + 1;
    }

    return counts;
  }, [initialClubs]);

  // Countries offered in the selector: restricted to the chosen continent.
  const selectableCountries = useMemo(() => {
    if (!selectedContinent) return undefined;

    const byCode = new Map<string, string>();

    for (const country of COUNTRIES) byCode.set(country.code, country.name);

    for (const club of initialClubs) {
      const code = club.country || club.institution?.country;
      if (code && !byCode.has(code)) byCode.set(code, getCountryName(code, code));
    }

    return [...byCode.entries()]
      .filter(([code]) => continentOf(code) === selectedContinent)
      .map(([code, name]) => ({ code, name }));
  }, [selectedContinent, initialClubs]);

  // 2. Compute available cities dynamically based on chosen Country
  const availableCities = useMemo(() => {
    if (!selectedCountry) {
      return citiesInDb;
    }

    // Cities for this country from DB clubs
    const citiesFromClubs = initialClubs
      .filter((c) => {
        const cCountry = c.country || c.institution?.country;
        return cCountry === selectedCountry;
      })
      .map((c) => c.city || c.institution?.city)
      .filter(Boolean) as string[];

    // Standard known cities for this country from geo.ts
    const standardCities = getCitiesForCountry(selectedCountry);

    return Array.from(new Set([...citiesFromClubs, ...standardCities])).sort((a, b) =>
      a.localeCompare(b, "fr")
    );
  }, [selectedCountry, initialClubs, citiesInDb]);

  // Handle country selection: dynamically resets city when country changes
  const handleCountryChange = (countryCode: string | null) => {
    setSelectedCountry(countryCode);
    setSelectedCity("ALL");
  };

  // Handle continent selection: country and city no longer make sense.
  const handleContinentChange = (continentCode: string | null) => {
    setSelectedContinent(continentCode);
    setSelectedCountry(null);
    setSelectedCity("ALL");
  };

  // Reset all filters
  const handleResetFilters = () => {
    setSelectedContinent(null);
    setSelectedCountry(null);
    setSelectedCity("ALL");
    setSearchQuery("");
    setSelectedCategory(null);
  };

  const hasActiveFilters = Boolean(
    selectedContinent ||
      selectedCountry ||
      (selectedCity && selectedCity !== "ALL") ||
      searchQuery.trim() ||
      selectedCategory
  );

  // Mobile : les filtres sont repliés par défaut pour laisser la place aux clubs.
  const [filtersOpen, setFiltersOpen] = useState(false);
  const activeFilterCount = [
    selectedContinent,
    selectedCountry,
    selectedCity !== "ALL" ? selectedCity : "",
    selectedCategory,
    searchQuery.trim(),
  ].filter(Boolean).length;

  // 3. Dynamic Real-Time Live Filtering
  const filteredClubs = useMemo(() => {
    return initialClubs.filter((club) => {
      const clubCountry = club.country || club.institution?.country;
      const clubCity = club.city || club.institution?.city;

      // Filter 0: Continent (derived from the club's country)
      if (selectedContinent && continentOf(clubCountry || null) !== selectedContinent) {
        return false;
      }

      // Filter 1: Country
      if (selectedCountry && clubCountry !== selectedCountry) {
        return false;
      }

      // Filter 2: City
      if (selectedCity && selectedCity !== "ALL") {
        if (!clubCity || normalizeText(clubCity) !== normalizeText(selectedCity)) {
          return false;
        }
      }

      // Filter 3: Category
      if (selectedCategory && club.categoryId !== selectedCategory) {
        return false;
      }

      // Filter 4: Keyword search on Name, Description, Institution, City
      if (searchQuery.trim()) {
        const queryNorm = normalizeText(searchQuery.trim());
        const nameNorm = normalizeText(club.name);
        const descNorm = normalizeText(club.description || "");
        const instNorm = normalizeText(club.institution?.name || "");
        const cityNorm = normalizeText(clubCity || "");
        const countryNorm = normalizeText(getCountryName(clubCountry));

        const matches =
          nameNorm.includes(queryNorm) ||
          descNorm.includes(queryNorm) ||
          instNorm.includes(queryNorm) ||
          cityNorm.includes(queryNorm) ||
          countryNorm.includes(queryNorm);

        if (!matches) return false;
      }

      return true;
    });
  }, [initialClubs, selectedContinent, selectedCountry, selectedCity, selectedCategory, searchQuery]);

  return (
    <div className="space-y-6">
      {/* ─── FILTRES DYNAMIQUES LIÉS (PAYS → VILLE → CLUB) ─────────────────── */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-4 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2 min-w-0">
            <SlidersHorizontal size={16} className="text-blue-600 shrink-0" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800 truncate">
              Filtres dynamiques des clubs
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-xs font-semibold text-rose-600 hover:text-rose-700 flex items-center gap-1 transition-colors cursor-pointer"
              >
                <RotateCcw size={12} />
                <span className="hidden sm:inline">Réinitialiser</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setFiltersOpen((open) => !open)}
              aria-expanded={filtersOpen}
              aria-controls="club-filters"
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
          id="club-filters"
          className={`${filtersOpen ? "space-y-4" : "hidden lg:block space-y-4"}`}
        >

        {/* Continent : restreint la liste des pays ET les résultats */}
        <div className="flex flex-wrap items-center gap-1.5 pb-1">
          <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1 mr-1">
            <Globe size={11} className="text-violet-600" /> Continent :
          </span>
          <button
            type="button"
            onClick={() => handleContinentChange(null)}
            className={`px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              !selectedContinent
                ? "bg-slate-900 text-white shadow-2xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            Tous
          </button>
          {CONTINENTS.filter((continent) => (continentCounts[continent.code] ?? 0) > 0).map(
            (continent) => (
              <button
                key={continent.code}
                type="button"
                onClick={() =>
                  handleContinentChange(selectedContinent === continent.code ? null : continent.code)
                }
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  selectedContinent === continent.code
                    ? "bg-blue-600 text-white shadow-2xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {continent.name}
                <span className="opacity-60"> ({continentCounts[continent.code]})</span>
              </button>
            )
          )}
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
              value={selectedCountry}
              onChange={handleCountryChange}
              allowAll={true}
              allLabel={
                selectedContinent
                  ? `Pays de ce continent (${selectableCountries?.length ?? 0})`
                  : "Tous les pays du monde"
              }
              countries={selectableCountries}
              placeholder="Sélectionner ou chercher un pays..."
            />
          </div>

          {/* CHAMP 2 : VILLE (chargée dynamiquement selon le pays choisi) */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <MapPin size={13} className="text-emerald-600" />
              <span>
                2. Ville{" "}
                {selectedCountry ? (
                  <>
                    (<CountryFlag code={selectedCountry} className="w-[14px] h-[10px] align-[-1px]" />{" "}
                    {getCountryName(selectedCountry)})
                  </>
                ) : (
                  ""
                )}
              </span>
            </label>
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs font-semibold hover:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100 focus:border-emerald-500 transition-all shadow-2xs cursor-pointer"
            >
              <option value="ALL">🏙️ Toutes les villes {selectedCountry ? `de ${getCountryName(selectedCountry)}` : ""}</option>
              {availableCities.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          {/* CHAMP 3 : RECHERCHE CLUB (saisie directe en temps réel) */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Search size={13} className="text-[#FF5A1F]" />
              <span>3. Club (Saisie directe)</span>
            </label>
            <div className="relative">
              <Search
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ex: Informatique, Hackathon, Robotique..."
                className="w-full h-10 pl-9 pr-8 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-900 placeholder:text-slate-400 hover:border-orange-300 focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-orange-500 transition-all shadow-2xs"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Catégories / Types Chips */}
        {categories.length > 0 && (
          <div className="pt-2 border-t border-slate-100 flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1 mr-1">
              <Tag size={11} className="text-indigo-600" /> Domaines :
            </span>
            <button
              type="button"
              onClick={() => setSelectedCategory(null)}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                !selectedCategory
                  ? "bg-slate-900 text-white shadow-2xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Tous les clubs
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() =>
                  setSelectedCategory(selectedCategory === cat.id ? null : cat.id)
                }
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  selectedCategory === cat.id
                    ? "bg-blue-600 text-white shadow-2xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        )}
        </div>
      </div>

      {/* ─── COMPTEUR EN DIRECT ────────────────────────────────────────────── */}
      <div className="flex items-center justify-between text-xs text-slate-500 px-1">
        <div className="flex items-center gap-2 flex-wrap">
          <span>
            <strong className="text-slate-900 font-extrabold text-sm">
              {filteredClubs.length}
            </strong>{" "}
            club(s) actif(s)
          </span>

          {selectedContinent && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-violet-50 text-violet-700 font-semibold border border-violet-200">
              <Globe size={11} />
              <span>{CONTINENTS.find((c) => c.code === selectedContinent)?.name ?? selectedContinent}</span>
            </span>
          )}

          {selectedCountry && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 font-semibold border border-blue-200">
              <CountryFlag code={selectedCountry} className="w-[15px] h-[11px]" />
              <span>{getCountryName(selectedCountry)}</span>
            </span>
          )}

          {selectedCity && selectedCity !== "ALL" && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
              <MapPin size={11} />
              <span>{selectedCity}</span>
            </span>
          )}

          {searchQuery && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-50 text-[#FF5A1F] font-semibold border border-orange-200">
              <span>&quot;{searchQuery}&quot;</span>
            </span>
          )}
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={handleResetFilters}
            className="text-xs text-blue-600 hover:underline font-semibold cursor-pointer shrink-0"
          >
            Afficher tout
          </button>
        )}
      </div>

      {/* ─── GRILLE DE CLUBS DYNAMIQUE ──────────────────────────────────────── */}
      {filteredClubs.length === 0 ? (
        <div className="clean-card p-12 text-center bg-white space-y-4 border border-slate-200 rounded-3xl shadow-sm">
          <Users size={44} className="mx-auto text-slate-300" />
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-800">
              Aucun club ne correspond à ces critères
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
              Essayez de modifier le pays, la ville ou d&apos;élargir le mot-clé de recherche pour afficher plus de clubs.
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-all shadow-xs cursor-pointer"
          >
            <RotateCcw size={13} />
            Réinitialiser tous les filtres
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in-50 duration-200">
          {filteredClubs.map((club) => (
            <ClubCard key={club.id} club={club as any} />
          ))}
        </div>
      )}
    </div>
  );
}
