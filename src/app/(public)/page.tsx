import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { clubsApi, institutionsApi } from "@/lib/api/endpoints";
import InstitutionCard from "@/components/institutions/InstitutionCard";
import ClubCard from "@/components/clubs/ClubCard";
import HeroCarousel from "@/components/shared/HeroCarousel";

// Le catalogue évolue (imports, certifications) : la page est rendue à chaque
// requête plutôt que figée au build. Cela évite aussi de dépendre de l'API au
// moment de la compilation.
export const dynamic = "force-dynamic";

async function getHomeData() {
  try {
    const [institutionsData, clubsData] = await Promise.all([
      institutionsApi.list({ sort: "subscribers", per_page: 4 }),
      clubsApi.list({ sort: "subscribers", per_page: 3 }),
    ]);

    // `clubsCount` is the API counter; keep the legacy `_count.clubs` shape the
    // institution card still reads.
    const institutions = institutionsData.institutions.map((institution) => ({
      ...institution,
      _count: { clubs: institution.clubsCount ?? 0 },
    }));

    // The user and post counters were never rendered and have no public
    // endpoint: only the two totals the API returns are kept.
    return {
      institutions,
      clubs: clubsData.clubs,
      stats: [institutionsData.total, clubsData.total] as const,
    };
  } catch {
    // API momentanément indisponible : la page reste consultable.
    return { institutions: [], clubs: [], stats: [0, 0] as const };
  }
}

export default async function HomePage() {
  const { institutions, clubs, stats } = await getHomeData();
  const [instCount, clubCount] = stats;

  return (
    <div className="flex flex-col min-h-screen bg-white">

      {/* â”€â”€â”€ Hero â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <section className="relative hero-radial-bg pt-12 pb-14 md:pt-16 md:pb-20 border-b border-slate-200/60">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <HeroCarousel />
        </div>
      </section>

      {/* â”€â”€â”€ Stats Bar â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <section className="bg-white border-b border-slate-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-3 gap-6 text-center">
            <div>
              <p className="text-3xl font-black text-slate-900">{instCount}</p>
              <p className="text-xs text-slate-500 font-medium mt-1">Établissements</p>
            </div>
            <div>
              <p className="text-3xl font-black text-slate-900">{clubCount}</p>
              <p className="text-xs text-slate-500 font-medium mt-1">Clubs & associations</p>
            </div>
            <div>
              <p className="text-3xl font-black text-blue-600">100 %</p>
              <p className="text-xs text-slate-500 font-medium mt-1">Gratuit</p>
            </div>
          </div>
        </div>
      </section>

      {/* â”€â”€â”€ Établissements â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <section className="py-12 sm:py-20 bg-[#f8fafc] border-b border-slate-200/60">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Établissements répertoriés
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Universités et grandes écoles du Togo avec leurs fiches complètes.
              </p>
            </div>
            <Link
              href="/etablissements"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700 transition-colors shrink-0"
            >
              Voir tout l&apos;annuaire ({instCount})
              <ArrowRight size={15} />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {institutions.map((inst) => (
              <InstitutionCard key={inst.id} institution={inst as any} compact />
            ))}
          </div>

        </div>
      </section>

      {/* â”€â”€â”€ Clubs & Associations â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <section className="py-12 sm:py-20 bg-white border-b border-slate-200/60">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Clubs & associations
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Les communautés étudiantes actives dans les technologies, le leadership et la culture.
              </p>
            </div>
            <Link
              href="/clubs"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700 transition-colors shrink-0"
            >
              Voir tous les clubs ({clubCount})
              <ArrowRight size={15} />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {clubs.map((club) => (
              <ClubCard key={club.id} club={club as any} />
            ))}
          </div>

        </div>
      </section>

      {/* â”€â”€â”€ Pour qui ? (3 colonnes, plus compact) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <section className="py-12 sm:py-20 bg-[#f8fafc] border-b border-slate-200/60">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">

          <div className="text-center max-w-xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Pour qui ?
            </h2>
            <p className="text-sm text-slate-500 mt-2">
              Une plateforme pensée pour toute la communauté universitaire togolaise.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { emoji: "ðŸŽ“", title: "Étudiants", desc: "Suivez votre établissement, rejoignez des clubs et ne manquez aucune annonce." },
              { emoji: "ðŸ§­", title: "Nouveaux bacheliers", desc: "Explorez les universités, comparez les filières et choisissez votre orientation." },
              { emoji: "ðŸ‘¥", title: "Clubs & asso.", desc: "Donnez de la visibilité à vos activités et recrutez de nouveaux membres." },
              { emoji: "ðŸ›ï¸", title: "Établissements", desc: "Disposez d'une page officielle certifiée pour communiquer avec les étudiants." },
            ].map((item) => (
              <div key={item.title} className="clean-card p-6 bg-white border border-slate-200">
                <div className="text-2xl mb-4">{item.emoji}</div>
                <h3 className="font-bold text-slate-900 text-sm mb-2">{item.title}</h3>
                <p className="text-xs text-slate-500 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* â”€â”€â”€ CTA Final â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <section className="py-12 sm:py-20 bg-white">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 text-center space-y-6">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Connectez dès aujourd&apos;hui votre vie universitaire.
          </h2>
          <p className="text-sm text-slate-500 leading-relaxed">
            Créez votre compte gratuitement pour vous abonner aux universités et clubs de votre choix
            et recevoir leurs annonces.
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <Link href="/auth/inscription">
              <Button size="lg" className="bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl px-7">
                Créer un compte étudiant
              </Button>
            </Link>
            <Link href="/etablissements">
              <Button size="lg" variant="outline" className="font-semibold rounded-xl px-6 text-slate-700">
                Consulter l&apos;annuaire
              </Button>
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
}
