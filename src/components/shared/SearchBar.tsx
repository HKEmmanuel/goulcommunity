"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Search, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface SearchBarProps {
  placeholder?: string;
  className?: string;
  variant?: "default" | "hero";
  defaultValue?: string;
  /**
   * Page sur laquelle envoyer la recherche. Par défaut, la recherche unifiée
   * (`/recherche`). Sur l'annuaire, on reste sur `/etablissements` en conservant
   * les filtres actifs (pays, ville, type…).
   */
  targetPath?: string;
}

export default function SearchBar({
  placeholder = "Rechercher un établissement, un club, une ville...",
  className,
  variant = "default",
  defaultValue = "",
  targetPath,
}: SearchBarProps) {
  const [query, setQuery] = useState(defaultValue);
  const router = useRouter();

  const handleSearch = useCallback(
    (customTerm?: string) => {
      const term = customTerm !== undefined ? customTerm : query;
      if (!term.trim()) return;

      if (targetPath) {
        // Conserve les filtres courants, remplace la recherche, revient en page 1.
        const params = new URLSearchParams(window.location.search);
        params.set("q", term.trim());
        params.delete("page");
        router.push(`${targetPath}?${params.toString()}`);
        return;
      }

      // Unified search page: institutions AND clubs in a single result list.
      router.push(`/recherche?q=${encodeURIComponent(term.trim())}`);
    },
    [query, router, targetPath]
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleSearch();
  };

  if (variant === "hero") {
    return (
      <div className={cn("w-full space-y-2.5", className)}>
        {/* Spotlight input bar matching goulcommunity-tg.web.app */}
        <div className="relative p-1 rounded-2xl bg-white shadow-sm border border-slate-200 flex items-center gap-2 min-w-0 group transition-all duration-200 focus-within:border-blue-500 focus-within:ring-3 focus-within:ring-blue-100">
          <div className="pl-3.5 text-slate-400 group-focus-within:text-blue-600 transition-colors shrink-0">
            <Search size={18} />
          </div>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className="flex-1 min-w-0 w-full py-2.5 text-slate-900 bg-transparent outline-none text-sm font-medium placeholder:text-slate-400"
          />
          <button
            onClick={() => handleSearch()}
            className="px-3 sm:px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs tracking-wide flex items-center gap-1.5 shadow-xs transition-all shrink-0 cursor-pointer active:scale-98"
            aria-label="Rechercher"
          >
            <span className="hidden sm:inline">Rechercher</span>
            <ArrowRight size={14} />
          </button>
        </div>

        {/* Quick Suggestion Chips */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
          <span className="text-[11px] text-slate-400 font-medium">Exemples :</span>
          {[
            { label: "Université de Lomé", term: "Lomé" },
            { label: "ESGIS", term: "ESGIS" },
            { label: "Université de Kara", term: "Kara" },
            { label: "Informatique", term: "Informatique" },
          ].map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={() => {
                setQuery(chip.term);
                handleSearch(chip.term);
              }}
              className="px-2.5 py-0.5 rounded-full bg-slate-100 hover:bg-slate-200 border border-slate-200 text-[11px] text-slate-600 font-medium transition-colors cursor-pointer"
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={cn("relative", className)}>
      <Search
        size={16}
        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
      />
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className="w-full h-10 pl-9 pr-4 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-all shadow-2xs"
      />
    </div>
  );
}
