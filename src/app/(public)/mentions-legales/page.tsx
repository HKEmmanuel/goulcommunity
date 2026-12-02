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

        <h2 className="text-base font-bold text-slate-900 dark:text-white pt-2">Sources des données</h2>
        <p>
          L&apos;annuaire s&apos;appuie sur le registre ouvert Research Organization Registry (ROR),
          publié sous licence CC0, complété par des listes officielles et des contributions
          d&apos;établissements. Les drapeaux proviennent du projet flag-icons (licence MIT).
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
