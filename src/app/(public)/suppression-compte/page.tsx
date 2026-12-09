import type { Metadata } from "next";
import Link from "next/link";
import { UserX, ArrowRight } from "lucide-react";

export const metadata: Metadata = {
  title: "Supprimer votre compte",
  description:
    "Comment supprimer définitivement votre compte GOULCOMMUNITY et les données associées, depuis le site ou l'application mobile.",
};

/**
 * Page exigée par Google Play : toute application permettant de créer un compte
 * doit exposer publiquement une procédure de suppression.
 */
export default function SuppressionComptePage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <header className="space-y-2">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-300 text-xs font-bold border border-blue-200 dark:border-blue-400/25">
          <UserX size={13} />
          Compte et données
        </span>
        <h1 className="text-3xl font-black text-slate-900 dark:text-white">
          Supprimer votre compte
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Vous pouvez supprimer définitivement votre compte GOULCOMMUNITY à tout moment,
          sans justification et sans frais.
        </p>
      </header>

      <section className="space-y-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          Depuis l&apos;application mobile
        </h2>
        <ol className="list-decimal pl-5 space-y-1">
          <li>Ouvrez l&apos;onglet <strong>Profil</strong>.</li>
          <li>Touchez <strong>Paramètres du compte</strong>.</li>
          <li>Choisissez <strong>Supprimer mon compte</strong>.</li>
          <li>Saisissez votre mot de passe pour confirmer.</li>
        </ol>

        <h2 className="text-base font-bold text-slate-900 dark:text-white pt-2">
          Depuis le site web
        </h2>
        <p>
          Connectez-vous, puis ouvrez{" "}
          <Link href="/dashboard/parametres" className="text-blue-700 hover:underline font-semibold">
            Paramètres du compte
          </Link>{" "}
          et choisissez <strong>Supprimer mon compte</strong>. La confirmation demande
          votre mot de passe : un simple jeton volé ne suffit pas.
        </p>

        <h2 className="text-base font-bold text-slate-900 dark:text-white pt-2">
          Par e-mail
        </h2>
        <p>
          Si vous n&apos;avez plus accès à votre compte, écrivez à{" "}
          <a href="mailto:mgoultg@gmail.com" className="text-blue-700 hover:underline">
            mgoultg@gmail.com
          </a>{" "}
          depuis l&apos;adresse concernée. Nous traitons la demande sous 30 jours.
        </p>

        <h2 className="text-base font-bold text-slate-900 dark:text-white pt-2">
          Ce qui est supprimé
        </h2>
        <ul className="list-disc pl-5 space-y-1">
          <li>Votre profil : nom, prénom, nom d&apos;utilisateur, e-mail, photo, parcours.</li>
          <li>Vos abonnements, notifications et jetons de connexion.</li>
          <li>Vos publications et vos commentaires.</li>
          <li>Vos rôles de page (club ou établissement) et vos demandes de gestion.</li>
        </ul>

        <h2 className="text-base font-bold text-slate-900 dark:text-white pt-2">
          Ce qui est conservé
        </h2>
        <p>
          Les journaux techniques (adresse IP, date de connexion) sont conservés 30 jours
          pour la sécurité, puis effacés. Aucune donnée n&apos;est conservée au-delà, sauf
          obligation légale.
        </p>

        <p className="text-xs text-slate-500 dark:text-slate-400 pt-2">
          La suppression est définitive : elle ne peut pas être annulée. Si vous êtes le
          dernier administrateur de la plateforme, le système vous demandera d&apos;en
          nommer un autre avant de poursuivre.
        </p>
      </section>

      <div className="flex flex-wrap gap-3">
        <Link
          href="/dashboard/parametres"
          className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold transition-colors"
        >
          Ouvrir mes paramètres
          <ArrowRight size={15} />
        </Link>
        <Link
          href="/confidentialite"
          className="inline-flex items-center gap-2 h-11 px-5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-sm font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        >
          Politique de confidentialité
        </Link>
      </div>
    </div>
  );
}
