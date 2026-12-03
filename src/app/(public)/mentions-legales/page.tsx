import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Mentions légales",
  description: "Éditeur, hébergement et propriété intellectuelle de GOULCOMMUNITY.",
};

export default function MentionsLegalesPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-black text-slate-900 dark:text-white">Mentions légales</h1>
        <p className="text-sm text-slate-500">Dernière mise à jour : décembre 2026</p>
      </header>

      <section className="space-y-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">Éditeur</h2>
        <p>
          GOULCOMMUNITY est une plateforme communautaire dédiée aux universitaires. Elle est
          éditée par le projet GOULCOMMUNITY, basé à Lomé, Togo.
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Contact : <a className="text-blue-700 hover:underline" href="mailto:mgoultg@gmail.com">mgoultg@gmail.com</a></li>
          <li>Téléphone : <a className="text-blue-700 hover:underline" href="tel:+22870013362">(+228) 70 01 33 62</a></li>
        </ul>

        <h2 className="text-base font-bold text-slate-900 dark:text-white pt-2">Hébergement</h2>
        <p>
          Le site est hébergé par Vercel Inc. (États-Unis) et l&apos;API par Render Services, Inc.
          (États-Unis), avec une base de données PostgreSQL hébergée chez le même prestataire.
        </p>

        <h2 id="sources" className="text-base font-bold text-slate-900 dark:text-white pt-2 scroll-mt-24">
          Sources des données
        </h2>
        <p>
          L&apos;annuaire s&apos;appuie sur des registres ouverts et des contributions. Chaque
          source est créditée ci-dessous, conformément à sa licence.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-xs border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
            <thead className="bg-slate-50 dark:bg-slate-800/60">
              <tr className="text-left">
                <th className="px-3 py-2 font-bold">Source</th>
                <th className="px-3 py-2 font-bold">Usage</th>
                <th className="px-3 py-2 font-bold">Licence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              <tr>
                <td className="px-3 py-2">
                  <a
                    href="https://ror.org"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-700 hover:underline"
                  >
                    Research Organization Registry (ROR)
                  </a>
                </td>
                <td className="px-3 py-2">Fiches des établissements d&apos;enseignement supérieur</td>
                <td className="px-3 py-2">CC0 1.0 (domaine public)</td>
              </tr>
              <tr>
                <td className="px-3 py-2">
                  <a
                    href="https://www.geonames.org"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-700 hover:underline"
                  >
                    GeoNames
                  </a>
                </td>
                <td className="px-3 py-2">Villes et localisations</td>
                <td className="px-3 py-2">CC BY 4.0</td>
              </tr>
              <tr>
                <td className="px-3 py-2">
                  <a
                    href="https://github.com/lipis/flag-icons"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-700 hover:underline"
                  >
                    flag-icons
                  </a>
                </td>
                <td className="px-3 py-2">Drapeaux des pays et territoires</td>
                <td className="px-3 py-2">MIT</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="text-xs text-slate-500">
          GeoNames est utilisé sous licence CC BY 4.0 : le crédit ci-dessus constitue
          l&apos;attribution requise. La notice MIT de flag-icons figure dans le fichier
          <code className="mx-1 px-1 rounded bg-slate-100 dark:bg-slate-800">THIRD-PARTY.md</code>
          du dépôt.
        </p>

        <h2 className="text-base font-bold text-slate-900 dark:text-white pt-2">Propriété intellectuelle</h2>
        <p>
          La marque, le logo et l&apos;interface GOULCOMMUNITY sont la propriété de leurs auteurs.
          Les contenus publiés par les établissements et les clubs restent la propriété de leurs
          émetteurs.
        </p>

        <h2 className="text-base font-bold text-slate-900 dark:text-white pt-2">Signalement</h2>
        <p>
          Pour signaler une fiche erronée, un contenu inapproprié ou une atteinte à un droit,
          écrivez à <a className="text-blue-700 hover:underline" href="mailto:mgoultg@gmail.com">mgoultg@gmail.com</a>.
          Nous traitons les signalements sous 7 jours ouvrés.
        </p>
      </section>
    </div>
  );
}
