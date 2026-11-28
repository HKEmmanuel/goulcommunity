"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, MapPin, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Sélecteur de ville avec recherche, sur le modèle du sélecteur de pays.
 *
 * Les villes viennent de l'API avec leur effectif réel : aucune ville sans
 * établissement n'est proposée, et le compteur affiché n'est jamais calculé sur
 * la page courante.
 */

export interface CityOption {
  name: string;
  count: number;
}

interface SearchableCitySelectProps {
  value?: string | null;
  onChange: (city: string | null) => void;
  cities: CityOption[];
  allLabel?: string;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

function normalizeText(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export default function SearchableCitySelect({
  value,
  onChange,
  cities,
  allLabel = "Toutes les villes",
  placeholder = "Sélectionner ou chercher une ville...",
  className = "",
  disabled = false,
}: SearchableCitySelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    if (isOpen) setTimeout(() => inputRef.current?.focus(), 50);
  }, [isOpen]);

  const filteredCities = useMemo(() => {
    if (!searchQuery.trim()) return cities;

    const query = normalizeText(searchQuery.trim());

    return cities.filter((city) => normalizeText(city.name).includes(query));
  }, [cities, searchQuery]);

  const selected = value && value !== "ALL" ? value : null;

  const handleSelect = (city: string | null) => {
    onChange(city);
    setIsOpen(false);
    setSearchQuery("");
  };

  return (
    <div ref={dropdownRef} className={`relative ${className}`}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        className="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs font-semibold flex items-center justify-between gap-2 hover:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100 focus:border-emerald-500 transition-all shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
      >
        <span className="flex items-center gap-2 truncate">
          <MapPin size={14} className="text-emerald-600 shrink-0" />
          <span className="truncate text-slate-900 font-bold">
            {selected ?? allLabel}
          </span>
        </span>
        <ChevronDown
          size={14}
          className={`text-slate-400 transition-transform duration-200 shrink-0 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute z-50 top-full mt-1.5 left-0 right-0 w-full sm:min-w-[260px] bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-100">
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
                placeholder="Tapez le nom d'une ville (ex: Lomé, Paris, Tokyo)..."
                className="w-full pl-8 pr-7 py-2 text-xs font-medium bg-white rounded-xl border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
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
                {filteredCities.length} ville(s) trouvée(s) pour &quot;{searchQuery}&quot;
              </p>
            )}
          </div>

          <div
            ref={listRef}
            className="max-h-60 overflow-y-auto divide-y divide-slate-100 scrollbar-thin"
          >
            <button
              type="button"
              onClick={() => handleSelect(null)}
              className={cn(
                "w-full px-3.5 py-2.5 text-left text-xs font-semibold flex items-center justify-between hover:bg-emerald-50 transition-colors cursor-pointer",
                !selected ? "bg-emerald-50 text-emerald-700 font-bold" : "text-slate-700"
              )}
            >
              <span className="flex items-center gap-2">
                <MapPin size={14} className="text-emerald-600" />
                <span>{allLabel}</span>
              </span>
              {!selected && <Check size={14} className="text-emerald-600" />}
            </button>

            {filteredCities.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-400">
                Aucune ville correspondant à &quot;{searchQuery}&quot;
              </div>
            ) : (
              filteredCities.map((city) => {
                const isSelected = selected === city.name;

                return (
                  <button
                    key={city.name}
                    type="button"
                    onClick={() => handleSelect(city.name)}
                    className={cn(
                      "w-full px-3.5 py-2 text-left text-xs flex items-center justify-between hover:bg-emerald-50 transition-colors cursor-pointer",
                      isSelected ? "bg-emerald-50/80 text-emerald-700 font-bold" : "text-slate-800 font-medium"
                    )}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <span className="truncate">{city.name}</span>
                      <span className="text-[10px] text-slate-400 font-semibold">
                        {city.count.toLocaleString("fr-FR")}
                      </span>
                    </span>
                    {isSelected && <Check size={14} className="text-emerald-600 shrink-0" />}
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
