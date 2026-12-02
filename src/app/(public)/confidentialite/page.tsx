import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Politique de confidentialité",
  description: "Quelles données GOULCOMMUNITY collecte, pourquoi, et comment exercer vos droits.",
};

export default function ConfidentialitePage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-black text-slate-900 dark:text-white">Politique de confidentialité</h1>
        <p className="text-sm text-slate-500">Dernière mise à jour : décembre 2026</p>
      </header>

      <section className="space-y-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">1. Données collectées</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li><strong>Compte</strong> : prénom, nom, nom d&apos;utilisateur, adresse e-mail, mot de passe (stocké haché, jamais lisible), photo si vous en ajoutez une.</li>
          <li><strong>Profil facultatif</strong> : établissement, domaine d&apos;études, ville, pays, compétences.</li>
          <li><strong>Usage</strong> : abonnements, publications, lectures d&apos;articles, notifications.</li>
        </ul>
        <p>
          La consultation de l&apos;annuaire ne nécessite aucun compte et ne collecte aucune donnée
          personnelle.
        </p>

        <h2 className="text-base font-bold text-slate-900 dark:text-white pt-2">2. Finalités</h2>
        <p>
          Authentifier votre compte, afficher votre profil aux autres membres, vous notifier les
          publications des pages suivies, assurer la modération et améliorer le service. Aucune
          donnée n&apos;est vendue, ni utilisée pour de la publicité ciblée.
        </p>

        <h2 className="text-base font-bold text-slate-900 dark:text-white pt-2">3. Base légale</h2>
        <p>
          Exécution du service que vous demandez en créant un compte, et intérêt légitime pour la
          sécurité et la modération de la plateforme.
        </p>

        <h2 className="text-base font-bold text-slate-900 dark:text-white pt-2">4. Conservation</h2>
        <p>
          Les données de compte sont conservées tant que le compte existe. À la suppression du
          compte, elles sont effacées, sauf obligation légale contraire. Les journaux techniques
          sont conservés 30 jours.
        </p>

        <h2 className="text-base font-bold text-slate-900 dark:text-white pt-2">5. Destinataires</h2>
        <p>
          Les données sont hébergées chez Vercel et Render (États-Unis). Elles ne sont transmises à
          aucun autre tiers, hors réquisition légale.
        </p>

        <h2 className="text-base font-bold text-slate-900 dark:text-white pt-2">6. Vos droits</h2>
        <p>
          Vous pouvez accéder à vos données, les corriger, les exporter ou demander la suppression
          de votre compte en écrivant à{" "}
          <a className="text-blue-700 hover:underline" href="mailto:mgoultg@gmail.com">mgoultg@gmail.com</a>.
          Réponse sous 30 jours.
        </p>

        <h2 className="text-base font-bold text-slate-900 dark:text-white pt-2">7. Cookies</h2>
        <p>
          Un seul cookie est utilisé : celui de votre session, indispensable pour rester connecté.
          Aucun cookie publicitaire ni traceur tiers n&apos;est déposé.
        </p>

        <h2 className="text-base font-bold text-slate-900 dark:text-white pt-2">8. Sécurité</h2>
        <p>
          Les échanges sont chiffrés (HTTPS), les mots de passe sont hachés avec bcrypt, et les
          accès aux données sont limités aux personnes habilitées.
        </p>
      </section>
    </div>
  );
}
