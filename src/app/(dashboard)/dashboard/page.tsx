import { requireAuth, getManagedPages } from "@/lib/session";
import { feedApi, notificationsApi, subscriptionsApi } from "@/lib/api/endpoints";
import Link from "next/link";
import {
  GraduationCap,
  Users,
  Bell,
  ArrowRight,
  Sparkles,
  BookOpen,
  Briefcase,
  Compass,
  Crown,
  Building2,
  Award,
  Shield,
  ShieldAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import PostCard from "@/components/posts/PostCard";
import { ROLE_LABELS, SYSTEM_ROLE_LABELS } from "@/lib/utils";

export const metadata = {
  title: "Tableau de bord | GOULCOMMUNITY Togo",
};

export default async function DashboardPage() {
  const user = await requireAuth();

  // Everything below comes from the Laravel API, which applies its own
  // authorisation rules. Nothing is read from the database directly here.
  const [subscriptionsData, notificationCount, pages, feed] = await Promise.all([
    subscriptionsApi.list(),
    notificationsApi.count(),
    getManagedPages(),
    feedApi.list(),
  ]);

  const subscriptions = subscriptionsData.subscriptions;
  const instCount = subscriptions.filter((s) => s.pageType === "INSTITUTION").length;
  const clubCount = subscriptions.filter((s) => s.pageType === "CLUB").length;
  const unreadCount = notificationCount.count;

  // Shape kept identical to the previous Prisma payload so the JSX is untouched.
  const managedPages = pages.map((page) => ({
    id: page.assignmentId,
    pageType: page.pageType,
    institution:
      page.pageType === "INSTITUTION" ? { name: page.name, slug: page.slug } : null,
    club:
      page.pageType === "CLUB"
        ? { name: page.name, slug: page.slug, isOfficial: page.isOfficial ?? false, institution: null }
        : null,
    role: { key: page.roleKey, name: page.roleName },
  }));

  const myManagedClubs = pages
    .filter((page) => page.pageType === "CLUB")
    .slice(0, 4)
    .map((page) => ({
      id: page.assignmentId,
      role: { name: page.roleName },
      club: {
        name: page.name,
        slug: page.slug,
        logo: page.logo,
        description: page.description,
        _count: { subscriptions: page.subscriberCount, posts: page.postsCount },
      },
    }));

  const recentPosts = feed.posts.slice(0, 5);

  return (
    <div className="space-y-8">
      {/* Welcome Hero Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#2563EB] text-white p-7 md:p-9 relative overflow-hidden shadow-xl border border-slate-800">
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-[#FF5A1F]/25 to-transparent rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-2xl relative z-10 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-xs font-bold text-orange-200">
              <Sparkles size={13} className="text-[#FF5A1F]" />
              <span>Campus Universitaire Togo 🇹🇬</span>
            </div>
            {user.systemRole && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-xs font-bold text-white shadow-2xs">
                {user.systemRole === "SUPER_ADMIN" && <ShieldAlert size={12} className="text-amber-400" />}
                {user.systemRole === "INSTITUTION_ADMIN" && <Building2 size={12} className="text-blue-300" />}
                {user.systemRole === "CLUB_LEADER" && <Crown size={12} className="text-emerald-300" />}
                {user.systemRole === "STUDENT" && <GraduationCap size={12} className="text-blue-200" />}
                {user.systemRole === "MODERATOR" && <Shield size={12} className="text-purple-300" />}
                <span>{SYSTEM_ROLE_LABELS[user.systemRole]?.label || user.systemRole}</span>
              </span>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Heureux de vous revoir, {user.firstName} !
          </h1>

          <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
            Voici les dernières annonces officielles et actualités de vos abonnements indépendants.
          </p>
        </div>
      </div>

      {/* Managed spaces if user has page roles */}
      {managedPages.length > 0 && (
        <div className="card-modern p-5 bg-gradient-to-r from-blue-50/70 via-indigo-50/40 to-white border-blue-200/90 shadow-2xs space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-blue-100">
            <div className="flex items-center gap-2">
              <Briefcase size={16} className="text-blue-700" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-blue-950">
                Vos Espaces de Gestion Dédiés ({managedPages.length})
              </h2>
            </div>
            <span className="text-[11px] text-blue-600 font-medium">
              Accès aux tableaux de bord de gouvernance
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {managedPages.map((up) => {
              const target = up.institution || up.club;
              const type = up.institution ? "institution" : "club";
              const isOfficialClub = up.club?.isOfficial;
              const isInstitution = Boolean(up.institution);
              const roleTitle = ROLE_LABELS[up.role.key] || up.role.name;

              return (
                <Link
                  key={up.id}
                  href={`/gestion/${type}/${target?.slug}`}
                  className="group p-3.5 bg-white border border-slate-200 hover:border-blue-400 rounded-2xl shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between"
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs ${
                          isInstitution
                            ? "bg-blue-50 text-blue-600"
                            : isOfficialClub
                            ? "bg-purple-50 text-purple-600"
                            : "bg-emerald-50 text-emerald-600"
                        }`}
                      >
                        {isInstitution ? <Building2 size={14} /> : isOfficialClub ? <GraduationCap size={14} /> : <Award size={14} />}
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {isInstitution ? "Établissement" : isOfficialClub ? "Club Officiel" : "Club"}
                      </span>
                    </div>

                    <ArrowRight size={14} className="text-slate-300 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all" />
                  </div>

                  <div>
                    <p className="text-xs font-bold text-slate-900 group-hover:text-blue-700 transition-colors line-clamp-1">
                      {target?.name}
                    </p>
                    <p className="text-[11px] font-medium text-slate-500 mt-0.5">
                      {roleTitle}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* Key Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <Link href="/dashboard/abonnements" className="block group">
          <div className="card-modern p-6 border-slate-200/90 group-hover:border-blue-300">
            <div className="flex items-center justify-between mb-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shadow-xs">
                <GraduationCap size={24} />
              </div>
              <ArrowRight size={16} className="text-slate-300 group-hover:text-blue-600 group-hover:translate-x-1 transition-all" />
            </div>
            <p className="text-3xl font-black text-slate-900">{instCount}</p>
            <p className="text-xs font-bold text-slate-500 mt-0.5">Établissements suivis</p>
          </div>
        </Link>

        <Link href="/dashboard/abonnements" className="block group">
          <div className="card-modern p-6 border-slate-200/90 group-hover:border-orange-300">
            <div className="flex items-center justify-between mb-3">
              <div className="w-12 h-12 rounded-2xl bg-orange-50 text-[#FF5A1F] flex items-center justify-center shadow-xs">
                <Users size={24} />
              </div>
              <ArrowRight size={16} className="text-slate-300 group-hover:text-[#FF5A1F] group-hover:translate-x-1 transition-all" />
            </div>
            <p className="text-3xl font-black text-slate-900">{clubCount}</p>
            <p className="text-xs font-bold text-slate-500 mt-0.5">Clubs &amp; Associations suivis</p>
          </div>
        </Link>

        <Link href="/dashboard/notifications" className="block group">
          <div className="card-modern p-6 border-slate-200/90 group-hover:border-rose-300">
            <div className="flex items-center justify-between mb-3">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center shadow-xs">
                <Bell size={24} />
              </div>
              <ArrowRight size={16} className="text-slate-300 group-hover:text-rose-500 group-hover:translate-x-1 transition-all" />
            </div>
            <div className="flex items-baseline gap-2">
              <p className="text-3xl font-black text-slate-900">{unreadCount}</p>
              {unreadCount > 0 && (
                <span className="text-xs font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full">
                  Nouveautés
                </span>
              )}
            </div>
            <p className="text-xs font-bold text-slate-500 mt-0.5">Publications non lues</p>
          </div>
        </Link>
      </div>

      {/* Mes Clubs Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <Users size={20} className="text-[#FF5A1F]" />
              Mes clubs
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Les clubs et associations que vous gérez.
            </p>
          </div>
          <Link
            href="/dashboard/mes-clubs"
            className="text-xs font-bold text-[#FF5A1F] hover:underline flex items-center gap-1 shrink-0"
          >
            <span>Voir tous mes clubs</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        {myManagedClubs.length === 0 ? (
          <div className="card-modern p-8 text-center space-y-4 border-dashed border-slate-300">
            <div className="w-12 h-12 rounded-2xl bg-orange-50 flex items-center justify-center mx-auto text-orange-400">
              <Users size={24} />
            </div>
            <div className="space-y-1">
              <h3 className="font-bold text-slate-800 text-sm">Vous ne gérez aucun club</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Créez votre premier club pour commencer à publier et rassembler votre communauté.
              </p>
            </div>
            <Link
              href="/dashboard/mes-clubs/creer"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FF5A1F] hover:underline"
            >
              Créer votre premier club <ArrowRight size={13} />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {myManagedClubs.map((up) => {
              const club = up.club!;
              return (
                <div
                  key={up.id}
                  className="card-modern p-5 border-slate-200/90 hover:border-orange-300 flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-black text-slate-900 truncate">{club.name}</p>
                      {club.description && (
                        <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                          {club.description}
                        </p>
                      )}
                    </div>
                    <span className="text-[0.65rem] bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full font-bold shrink-0 mt-0.5">
                      {up.role.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-slate-500 font-semibold">
                    <span>{club._count.subscriptions} abonnés</span>
                    <span className="text-slate-300">·</span>
                    <span>{club._count.posts} publications</span>
                  </div>
                  <div className="flex gap-2 mt-auto">
                    <Link
                      href={`/gestion/club/${club.slug}`}
                      className="flex-1 text-center text-xs font-bold px-3 py-1.5 rounded-lg bg-slate-900 text-white hover:bg-slate-700 transition-colors"
                    >
                      Gérer
                    </Link>
                    <Link
                      href={`/gestion/club/${club.slug}/publications`}
                      className="flex-1 text-center text-xs font-bold px-3 py-1.5 rounded-lg border border-orange-300 text-orange-600 hover:bg-orange-50 transition-colors"
                    >
                      Publier
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Feed Preview Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <BookOpen size={20} className="text-[#FF5A1F]" />
              Dernières annonces de vos abonnements
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Publications en direct des établissements et clubs que vous suivez.
            </p>
          </div>
          <Link
            href="/dashboard/fil-actualite"
            className="text-xs font-bold text-[#FF5A1F] hover:underline flex items-center gap-1 shrink-0"
          >
            <span>Voir tout le fil</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        {recentPosts.length === 0 ? (
          <div className="card-modern p-10 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
              <Compass size={28} />
            </div>
            <div className="space-y-1">
              <h3 className="font-bold text-slate-800 text-sm">Votre fil d&apos;actualité est vide</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Abonnez-vous à vos écoles et clubs pour recevoir leurs communications en direct ici.
              </p>
            </div>
            <div className="flex justify-center gap-3 pt-2">
              <Link href="/etablissements">
                <Button size="sm">Explorer les universités</Button>
              </Link>
              <Link href="/clubs">
                <Button size="sm" variant="outline">Explorer les clubs</Button>
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {recentPosts.map((post) => (
              <PostCard
                key={post.id}
                post={post as any}
                sourceName={post.institution?.name || post.club?.name || "Page"}
                sourceLogo={post.institution?.logo || post.club?.logo}
                sourceSlug={post.institution?.slug || post.club?.slug}
                isRead={post.isRead ?? false}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
