import Link from "next/link";
import { WifiOff, ArrowRight, RotateCw } from "lucide-react";

export const metadata = {
  title: "Hors connexion",
  description: "Vous êtes hors connexion. Les pages déjà consultées restent accessibles.",
};

/**
 * Page de secours du service worker.
 *
 * Volontairement autonome : aucun appel réseau, aucune donnée — elle doit
 * s'afficher même quand tout le reste échoue.
 */
export default function OfflinePage() {
  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-16 bg-slate-50 dark:bg-[#0b1220]">
      <div className="w-full max-w-md text-center space-y-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/logo-goul.png"
          alt="GOUL COMMUNITY"
          width={72}
          height={72}
          className="mx-auto rounded-full bg-white ring-1 ring-slate-200 shadow-sm"
        />

        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[11px] font-bold">
            <WifiOff size={12} />
            Hors connexion
          </span>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">
            Pas de réseau pour le moment
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Les pages que vous avez déjà consultées restent accessibles. La recherche,
            la connexion et les formulaires nécessitent une connexion.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <a
            href="/"
            className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-xs transition-colors"
          >
            <RotateCw size={15} />
            Réessayer
          </a>
          <Link
            href="/etablissements"
            className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-bold hover:bg-slate-50 transition-colors"
          >
            Voir l&apos;annuaire
            <ArrowRight size={15} />
          </Link>
        </div>

        <p className="text-[11px] text-slate-400">
          Astuce : ajoutez GOULCOMMUNITY à votre écran d&apos;accueil pour la consulter
          comme une application.
        </p>
      </div>
    </main>
  );
}
