import { requireAuth, getManagedPages } from "@/lib/session";
import Link from "next/link";
import {
  Users,
  Plus,
  Settings,
  Newspaper,
  ArrowRight,
  Edit2,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "Mes clubs | GOULCOMMUNITY",
};

export default async function MesClubsPage() {
  await requireAuth("/dashboard/mes-clubs");

  // Clubs the API says the user administers (active assignments only).
  const pages = await getManagedPages();

  const userClubRoles = pages
    .filter((page) => page.pageType === "CLUB")
    .map((page) => ({
      id: page.assignmentId,
      role: { name: page.roleName },
      club: {
        id: page.pageId,
        name: page.name,
        slug: page.slug,
        logo: page.logo,
        description: page.description,
        verificationStatus: page.verificationStatus,
      },
    }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-[#E2E8F0]">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Users size={24} className="text-[#202A8D]" />
            Mes clubs
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Gérez les clubs dont vous êtes responsable.
          </p>
        </div>
        <Link href="/dashboard/mes-clubs/creer">
          <Button variant="primary" className="gap-2">
            <Plus size={16} />
            Créer un club
          </Button>
        </Link>
      </div>

      {/* Club List */}
      {userClubRoles.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm p-12 text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-orange-50 flex items-center justify-center mx-auto text-[#B45F2C]">
            <Users size={32} />
          </div>
          <div className="space-y-1">
            <h2 className="font-black text-slate-900 dark:text-slate-100 text-lg">
              Vous ne gérez aucun club
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              Créez votre premier club pour commencer à publier des annonces et
              gérer vos membres.
            </p>
          </div>
          <Link href="/dashboard/mes-clubs/creer">
            <Button variant="primary" className="gap-2">
              <Plus size={16} />
              Créer votre premier club
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {userClubRoles.map((upr) => {
            const club = upr.club;
            if (!club) return null;
            return (
              <div
                key={upr.id}
                className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm p-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  {/* Club info */}
                  <div className="flex items-start gap-4 min-w-0">
                    {/* Logo / Avatar */}
                    <div className="w-12 h-12 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center shrink-0 overflow-hidden">
                      {club.logo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={club.logo}
                          alt={club.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Users size={22} className="text-[#B45F2C]" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="font-black text-slate-900 dark:text-slate-100 text-base">
                          {club.name}
                        </h2>
                        {/* Role Badge */}
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-orange-100 text-[#B45F2C] border border-orange-200">
                          {upr.role.name}
                        </span>
                        {club.verificationStatus === "VERIFIED" && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                            ✓ Vérifié
                          </span>
                        )}
                      </div>
                      {club.description && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                          {club.description}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Action buttons */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Link href={`/gestion/club/${club.slug}`}>
                      <Button
                        size="sm"
                        variant="primary"
                        className="gap-1.5 text-xs"
                      >
                        <Edit2 size={13} />
                        Gérer
                      </Button>
                    </Link>

                    <Link href={`/dashboard/mes-clubs/${club.id}/parametres`}>
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-1.5 text-xs"
                      >
                        <Settings size={13} />
                        Paramètres
                      </Button>
                    </Link>

                    <Link href={`/gestion/club/${club.slug}/publications`}>
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-1.5 text-xs"
                      >
                        <Newspaper size={13} />
                        Publications
                        <ArrowRight size={12} />
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
