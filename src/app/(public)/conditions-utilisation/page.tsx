import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Conditions d'utilisation",
  description: "Règles d'usage de la plateforme GOULCOMMUNITY.",
};

export default function ConditionsPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-black text-slate-900 dark:text-white">Conditions d&apos;utilisation</h1>
        <p className="text-sm text-slate-500">Dernière mise à jour : décembre 2026</p>
      </header>

      <section className="space-y-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">1. Objet</h2>
        <p>
          GOULCOMMUNITY met à disposition un annuaire des établissements d&apos;enseignement
          supérieur et un espace communautaire (clubs, publications, abonnements). La consultation
          de l&apos;annuaire est libre et gratuite, sans inscription.
        </p>

        <h2 className="text-base font-bold text-slate-900 dark:text-white pt-2">2. Compte</h2>
        <p>
          La création d&apos;un compte est nécessaire pour publier, s&apos;abonner ou gérer une page.
          Vous vous engagez à fournir des informations exactes et à garder votre mot de passe
          confidentiel. Un compte est personnel : il ne se partage pas.
        </p>

        <h2 className="text-base font-bold text-slate-900 dark:text-white pt-2">3. Contenus publiés</h2>
        <p>
          Vous restez responsable des contenus que vous publiez. Sont interdits : propos haineux,
          harcèlement, contenus diffamatoires, usurpation d&apos;identité, données personnelles de
          tiers sans leur accord, et toute publication contraire à la loi togolaise.
        </p>

        <h2 className="text-base font-bold text-slate-900 dark:text-white pt-2">4. Modération</h2>
        <p>
          Les publications peuvent être retirées et les comptes suspendus en cas de manquement.
          Un recours est possible par e-mail à{" "}
          <a className="text-blue-700 hover:underline" href="mailto:mgoultg@gmail.com">mgoultg@gmail.com</a>.
        </p>

        <h2 className="text-base font-bold text-slate-900 dark:text-white pt-2">5. Exactitude de l&apos;annuaire</h2>
        <p>
          Les fiches proviennent de registres publics et de contributions. Malgré nos vérifications,
          une fiche peut être incomplète ou obsolète : elle ne constitue pas une attestation
          officielle de reconnaissance par un ministère.
        </p>

        <h2 className="text-base font-bold text-slate-900 dark:text-white pt-2">6. Disponibilité</h2>
        <p>
          Le service est fourni « en l&apos;état ». Il peut être interrompu pour maintenance. Une
          partie de l&apos;application reste consultable hors connexion, à partir des pages déjà
          visitées.
        </p>

        <h2 className="text-base font-bold text-slate-900 dark:text-white pt-2">7. Droit applicable</h2>
        <p>Les présentes conditions sont soumises au droit togolais.</p>
      </section>
    </div>
  );
}
