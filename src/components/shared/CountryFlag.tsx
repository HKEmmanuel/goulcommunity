import { Globe } from "lucide-react";
import { hasFlag } from "@/lib/flag-codes";
import { cn } from "@/lib/utils";
import { getCountryName } from "@/lib/geo";

/**
 * Drapeau d'un pays, en image SVG.
 *
 * Les emojis drapeaux (🇹🇬) ne sont pas rendus sur Windows — le système affiche
 * les lettres régionales « TG ». Cette image garantit le même rendu partout.
 *
 * Le nom du pays est presque toujours affiché à côté : le drapeau est donc
 * décoratif (`alt=""`) pour ne pas être lu deux fois par les lecteurs d'écran.
 * Un globe sert de repli quand aucun drapeau n'existe pour le code fourni.
 */

interface CountryFlagProps {
  code?: string | null;
  /** Classes de taille, par défaut 20 × 15 px. */
  className?: string;
  /** Affiche un globe au lieu de rien quand le code est inconnu. */
  withFallback?: boolean;
}

export default function CountryFlag({ code, className, withFallback = true }: CountryFlagProps) {
  const normalized = (code ?? "").trim().toLowerCase();

  if (!hasFlag(normalized)) {
    if (!withFallback) return null;

    return (
      <Globe
        aria-hidden
        className={cn("inline-block shrink-0 text-slate-400", className ?? "w-5 h-[15px]")}
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/flags/${normalized}.svg`}
      alt=""
      aria-hidden
      loading="lazy"
      decoding="async"
      title={getCountryName(normalized.toUpperCase(), normalized.toUpperCase())}
      className={cn(
        "inline-block shrink-0 rounded-[2px] object-cover ring-1 ring-black/10 align-[-2px]",
        className ?? "w-5 h-[15px]"
      )}
    />
  );
}
