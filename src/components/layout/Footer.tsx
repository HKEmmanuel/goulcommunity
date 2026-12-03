import Link from "next/link";
import { GraduationCap, Mail, MapPin, Phone } from "lucide-react";

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#0f172a] text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 pb-10 border-b border-slate-800">
          {/* Brand Presentation */}
          <div className="lg:col-span-2 space-y-3.5">
            <Link href="/" className="flex items-center gap-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand/logo-goul.png"
                alt="GOUL COMMUNITY"
                width={34}
                height={34}
                className="rounded-full object-cover bg-white ring-1 ring-white/20 shadow-xs"
              />
              <div className="flex items-center gap-1.5">
                <span className="text-base font-black text-white tracking-tight">
                  GOULCOMMUNITY
                </span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-blue-900/60 text-blue-300 border border-blue-700/60 uppercase">
                  TG
                </span>
              </div>
            </Link>

            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
              La communauté des universitaires du monde entier, lancée au Togo.
              Explorez les universités et grandes écoles, rejoignez les clubs et
              suivez la vie des campus.
            </p>

            <div className="flex items-center gap-2 text-xs text-slate-400 pt-1">
              <MapPin size={13} className="text-blue-400 shrink-0" />
              <span>Lomé, République Togolaise</span>
            </div>
          </div>

          {/* Column 1: Navigation */}
          <div className="space-y-3">
            <h4 className="font-bold text-xs uppercase tracking-wider text-white">
              Annuaire &amp; Campus
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link
                  href="/etablissements"
                  className="hover:text-white transition-colors"
                >
                  Universités &amp; Grandes Écoles
                </Link>
              </li>
              <li>
                <Link
                  href="/clubs"
                  className="hover:text-white transition-colors"
                >
                  Clubs &amp; Associations
                </Link>
              </li>
              <li>
                <Link
                  href="/blog"
                  className="hover:text-white transition-colors"
                >
                  Actualités &amp; Blog
                </Link>
              </li>
              <li>
                <Link
                  href="/recherche"
                  className="hover:text-white transition-colors"
                >
                  Moteur de recherche
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 2: Espaces */}
          <div className="space-y-3">
            <h4 className="font-bold text-xs uppercase tracking-wider text-white">
              Espaces Membres
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link
                  href="/auth/connexion"
                  className="hover:text-white transition-colors"
                >
                  Connexion compte
                </Link>
              </li>
              <li>
                <Link
                  href="/auth/inscription"
                  className="hover:text-white transition-colors"
                >
                  Inscription étudiant
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard"
                  className="hover:text-white transition-colors"
                >
                  Tableau de bord
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/fil-actualite"
                  className="hover:text-white transition-colors"
                >
                  Fil d&apos;actualité
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/notifications"
                  className="hover:text-white transition-colors"
                >
                  Centre de notifications
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Contact */}
          <div className="space-y-3">
            <h4 className="font-bold text-xs uppercase tracking-wider text-white">
              Contact &amp; Support
            </h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li className="flex items-center gap-2">
                <Mail size={13} className="text-slate-400 shrink-0" />
                <a
                  href="mailto:mgoultg@gmail.com"
                  className="hover:text-white transition-colors"
                >
                  mgoultg@gmail.com
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Phone size={13} className="text-slate-400 shrink-0" />
                <a
                  href="tel:+22870013362"
                  className="hover:text-white transition-colors"
                >
                  (+228) 70 01 33 62
                </a>
              </li>
            </ul>
            <div className="pt-2">
              <span className="text-[10px] text-slate-400 bg-slate-800/80 px-2.5 py-1 rounded-md border border-slate-700/60 inline-block">
                Version 1.0 • Togo
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Credits */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <p>&copy; {year} GOULCOMMUNITY. Tous droits réservés. Lomé, Togo.</p>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
            <Link
              href="/mentions-legales"
              className="hover:text-white transition-colors"
            >
              Mentions légales
            </Link>
            <Link
              href="/conditions-utilisation"
              className="hover:text-white transition-colors"
            >
              Conditions d&apos;utilisation
            </Link>
            <Link
              href="/confidentialite"
              className="hover:text-white transition-colors"
            >
              Confidentialité
            </Link>
          </div>
        </div>

        {/* Crédits des sources de données.
            Les licences CC BY 4.0 (GeoNames) et MIT (flag-icons) exigent une
            attribution visible : elle est regroupée sur la page des mentions
            légales, accessible en un clic depuis cette ligne. 
        <p className="pt-3 text-[10px] text-slate-500">
          <Link href="/mentions-legales#sources" className="underline hover:text-slate-300">
            Sources des données
          </Link>
          <span className="mx-1.5">·</span>
          Annuaire ROR, localisations GeoNames, drapeaux flag-icons
        </p>*/}
      </div>
    </footer>
  );
}
