import Link from "next/link";
import { MapPin, ArrowRight } from "lucide-react";

interface NearbyBannerProps {
  countryCode: string;
  countryName: string;
  /** Nombre de résultats dans ce pays, s'il est connu. */
  count: number | null;
  /** Libellé de ce qui est mis en avant (« établissements », « clubs »). */
  noun: string;
  /** Chemin complet du filtre, par exemple `/etablissements?country=TG`. */
  href: string;
}

/**
 * Bandeau « autour de vous ».
 *
 * Il ne filtre jamais tout seul : masquer 30 000 fiches derrière une détection
 * d'IP serait déroutant. On propose, l'utilisateur décide — et s'il ne fait
 * rien, le catalogue mondial reste affiché.
 */
export default function NearbyBanner({
  countryCode,
  countryName,
  count,
  noun,
  href,
}: NearbyBannerProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-blue-200/70 dark:border-blue-400/25 bg-blue-50/60 dark:bg-blue-500/10 px-4 py-3">
      <div className="flex items-start gap-2.5 min-w-0">
        <MapPin size={16} className="mt-0.5 shrink-0 text-blue-700 dark:text-blue-300" />
        <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
          <span className="font-bold text-slate-900 dark:text-white">Autour de vous : {countryName}</span>
          {count !== null && (
            <>
              {" "}— {count.toLocaleString("fr-FR")} {noun}
            </>
          )}
        </p>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <Link
          href={href}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 dark:text-blue-300 hover:underline"
        >
          Explorer près de chez moi
          <ArrowRight size={13} />
        </Link>
        <span className="text-[10px] text-slate-400 dark:text-slate-500">
          {countryCode}
        </span>
      </div>
    </div>
  );
}
