import { searchApi } from "@/lib/api/endpoints";
import InstitutionCard from "@/components/institutions/InstitutionCard";
import ClubCard from "@/components/clubs/ClubCard";
import SearchBar from "@/components/shared/SearchBar";
import { Search, GraduationCap, Users } from "lucide-react";

interface PageProps {
  searchParams: Promise<{ q?: string }>;
}

export const metadata = {
  title: "Recherche | GOULCOMMUNITY",
};

export default async function SearchPage({ searchParams }: PageProps) {
  const { q = "" } = await searchParams;

  const results = q.trim() ? await searchApi.query(q) : null;
  const institutions = results ? results.institutions.slice(0, 12) : [];
  const clubs = results ? results.clubs.slice(0, 12) : [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="max-w-2xl mx-auto mb-10">
        <h1 className="text-3xl font-black text-slate-900 dark:text-slate-100 text-center mb-6">
          Rechercher sur GOULCOMMUNITY
        </h1>
        <SearchBar
          placeholder="Nom d'une université, école, club ou spécialité..."
          defaultValue={q}
          variant="hero"
        />
      </div>

      {q.trim() && (
        <div className="space-y-12">
          {/* Institutions */}
          <section>
            <div className="flex items-center gap-2 mb-6 pb-2 border-b border-[#E2E8F0]">
              <GraduationCap size={22} className="text-[#202A8D]" />
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                Établissements ({institutions.length})
              </h2>
            </div>
            {institutions.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 italic">Aucun établissement ne correspond à votre recherche.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {institutions.map((inst) => (
                  <InstitutionCard key={inst.id} institution={inst as any} />
                ))}
              </div>
            )}
          </section>

          {/* Clubs */}
          <section>
            <div className="flex items-center gap-2 mb-6 pb-2 border-b border-[#E2E8F0]">
              <Users size={22} className="text-[#F97316]" />
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                Clubs &amp; Associations ({clubs.length})
              </h2>
            </div>
            {clubs.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 italic">Aucun club ne correspond à votre recherche.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {clubs.map((club) => (
                  <ClubCard key={club.id} club={club as any} />
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
