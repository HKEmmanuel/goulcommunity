"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { Search, ChevronDown, Check, X, Globe } from "lucide-react";
import { COUNTRIES, CountryInfo, getCountry } from "@/lib/geo";
import CountryFlag from "@/components/shared/CountryFlag";

interface SearchableCountrySelectProps {
  value?: string | null;
  onChange: (countryCode: string | null) => void;
  allowAll?: boolean;
  allLabel?: string;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  /**
   * Codes présents dans les données mais absents de la liste de référence
   * (territoires, zones : Hong Kong, Porto Rico, Kosovo…). Sans eux, ces
   * établissements seraient inaccessibles au filtre.
   */
  extraCountries?: { code: string; name: string }[];
  /**
   * Restreint la liste à ces pays (ex. après sélection d'un continent). Quand
   * la prop est absente, la liste de référence complète est utilisée.
   */
  countries?: { code: string; name: string }[];
}

// Remove accents for fuzzy typing matching (e.g. "benin" matches "Bénin", "cote" matches "Côte d'Ivoire")
function normalizeText(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export default function SearchableCountrySelect({
  value,
  onChange,
  allowAll = true,
  allLabel = "Tous les pays du monde",
  placeholder = "Sélectionner un pays...",
  className = "",
  disabled = false,
  extraCountries = [],
  countries,
}: SearchableCountrySelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearchQuery("");
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Focus search input when dropdown opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  // Countries known by the bundled reference list, completed with the ones that
  // only exist in the data (territories and areas). `countries` restricts the
  // base list, e.g. to the countries of the selected continent.
  const allCountries = useMemo<CountryInfo[]>(() => {
    const base: CountryInfo[] = countries
      ? countries.map((c) => ({ code: c.code, name: c.name, flag: "", cities: [] }))
      : COUNTRIES;

    const known = new Set(base.map((c) => c.code));
    const extras: CountryInfo[] = extraCountries
      .filter((c) => c.code && !known.has(c.code))
      .map((c) => ({ code: c.code, name: c.name, flag: "", cities: [] }));

    return [...base, ...extras];
  }, [countries, extraCountries]);

  const selectedCountry = useMemo(() => {
    if (!value || value === "ALL") return null;
    return getCountry(value) ?? allCountries.find((c) => c.code === value);
  }, [value, allCountries]);

  // Filter countries as the user types letters
  const filteredCountries = useMemo(() => {
    if (!searchQuery.trim()) return allCountries;
    const queryNorm = normalizeText(searchQuery.trim());
    return allCountries.filter(
      (c) =>
        normalizeText(c.name).includes(queryNorm) ||
        c.code.toLowerCase().includes(queryNorm)
    );
  }, [searchQuery, allCountries]);

  const handleSelect = (code: string | null) => {
    onChange(code);
    setIsOpen(false);
    setSearchQuery("");
  };

  return (
    <div ref={dropdownRef} className={`relative ${className}`}>
      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        className="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs font-semibold flex items-center justify-between gap-2 hover:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-all shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
      >
        <span className="flex items-center gap-2 truncate">
          {selectedCountry ? (
            <>
              <CountryFlag code={selectedCountry.code} className="w-5 h-[15px]" />
              <span className="truncate text-slate-900 font-bold">{selectedCountry.name}</span>
            </>
          ) : (
            <>
              <Globe size={15} className="text-blue-600 shrink-0" />
              <span className="text-slate-700 font-semibold truncate">
                {allowAll ? allLabel : placeholder}
              </span>
            </>
          )}
        </span>
        <ChevronDown
          size={14}
          className={`text-slate-400 transition-transform duration-200 shrink-0 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {/* Dropdown Menu with Live Search Filter */}
      {isOpen && (
        <div className="absolute z-50 top-full mt-1.5 left-0 right-0 w-full sm:min-w-[260px] bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-100">
          {/* Live Search Input inside Dropdown */}
          <div className="p-2.5 border-b border-slate-100 bg-slate-50/70">
            <div className="relative">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                ref={inputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tapez le nom d'un pays (ex: Togo, Bénin, France)..."
                className="w-full pl-8 pr-7 py-2 text-xs font-medium bg-white rounded-xl border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                >
                  <X size={13} />
                </button>
              )}
            </div>
            {searchQuery && (
              <p className="text-[10px] text-slate-400 mt-1.5 px-1 font-medium">
                {filteredCountries.length} pays trouvé(s) pour &quot;{searchQuery}&quot;
              </p>
            )}
          </div>

          {/* List of Countries */}
          <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 scrollbar-thin">
            {allowAll && !searchQuery && (
              <button
                type="button"
                onClick={() => handleSelect(null)}
                className={`w-full px-3.5 py-2.5 text-left text-xs font-semibold flex items-center justify-between hover:bg-blue-50 transition-colors cursor-pointer ${
                  !value || value === "ALL" ? "bg-blue-50 text-blue-700 font-bold" : "text-slate-700"
                }`}
              >
                <span className="flex items-center gap-2">
                  <Globe size={14} className="text-blue-600" />
                  <span>{allLabel}</span>
                </span>
                {(!value || value === "ALL") && <Check size={14} className="text-blue-600" />}
              </button>
            )}

            {filteredCountries.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-400">
                Aucun pays correspondant à &quot;{searchQuery}&quot;
              </div>
            ) : (
              filteredCountries.map((country) => {
                const isSelected = value === country.code;
                return (
                  <button
                    key={country.code}
                    type="button"
                    onClick={() => handleSelect(country.code)}
                    className={`w-full px-3.5 py-2 text-left text-xs flex items-center justify-between hover:bg-blue-50 transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-blue-50/80 text-blue-700 font-bold"
                        : "text-slate-800 font-medium"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <CountryFlag code={country.code} className="w-5 h-[15px]" />
                      <span className="truncate">{country.name}</span>
                    </span>
                    {isSelected && <Check size={14} className="text-blue-600 shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
