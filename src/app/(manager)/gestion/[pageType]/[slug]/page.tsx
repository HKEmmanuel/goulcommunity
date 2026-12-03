import { notFound } from "next/navigation";
import Link from "next/link";
import { ApiError } from "@/lib/api/config";
import { clubsApi, institutionsApi, postsApi } from "@/lib/api/endpoints";
import type { Club, Institution } from "@/lib/api/types";
import { Users, Newspaper, Bell, Eye, Plus, ArrowRight, Settings, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import AffiliationRequestsManager, {
  type AffiliationRequestItem,
} from "@/components/clubs/AffiliationRequestsManager";

interface PageProps {
  params: Promise<{ pageType: string; slug: string }>;
}

export default async function ManagerOverviewPage({ params }: PageProps) {
  const { pageType, slug } = await params;
  const upperType = pageType.toUpperCase() as "INSTITUTION" | "CLUB";

  // Fetch the page entity (the API accepts either a slug or an id).
  let page: Institution | Club;
  try {
    page = upperType === "INSTITUTION"
      ? (await institutionsApi.get(slug)).institution
      : (await clubsApi.get(slug)).club;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }

  const clubData = upperType === "CLUB" ? (page as Club) : null;
  const institutionData = upperType === "INSTITUTION" ? (page as Institution) : null;

  const subCount = page.subscriberCount;
  // `scope=manage` counts every status (drafts included), like the previous
  // database count.
  const { posts: recentPosts, total: postCount } = await postsApi.byPage(upperType, page.id, {
    per_page: 5,
    scope: "manage",
  });

  // Pending requests depending on page type.
  // The public club payload does not include incoming requests: the API only
  // exposes them through the club's management endpoint.
  let pendingClubRequests: AffiliationRequestItem[] = [];
  if (clubData) {
    try {
      const { club: managedClub } = await clubsApi.management(clubData.id);
      pendingClubRequests = (managedClub.incomingAffiliations ??
        []) as unknown as AffiliationRequestItem[];
    } catch (error) {
      // The management payload requires MANAGE_INFO: keep the dashboard usable
      // for a manager who only holds MANAGE_ACCESS.
      if (!(error instanceof ApiError && error.status === 403)) throw error;
    }
  }
  // Requests targeting an institution (requires VALIDATE_AFFILIATION there).
  let pendingInstitutionRequests: AffiliationRequestItem[] = [];
  if (institutionData) {
    const { pendingAffiliations } = await institutionsApi.affiliations(institutionData.id);
    pendingInstitutionRequests = pendingAffiliations as unknown as AffiliationRequestItem[];
  }
  const subClubs = clubData?.subClubs ?? [];
  const parentClub = clubData?.parentClub ?? null;

  // The institution payload embeds its active clubs (`clubs`); `clubsCount` is
  // only returned by the list endpoint.
  const attachedClubsCount = institutionData
    ? (institutionData.clubsCount ??
      (institutionData as Institution & { clubs?: unknown[] }).clubs?.length ??
      0)
    : 0;

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-slate-100">
            Tableau de bord : {page.name}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Gérez votre communication officielle, vos publications et vos collaborateurs autorisés.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {upperType === "CLUB" && (
            <Link href={`/dashboard/mes-clubs/${page.id}/parametres`}>
              <Button variant="outline" size="sm" className="gap-2 text-xs">
                <Settings size={15} />
                Paramètres &amp; Logo
              </Button>
            </Link>
          )}
          <Link href={`/gestion/${pageType}/${slug}/publications`}>
            <Button variant="primary" size="sm" className="gap-2">
              <Plus size={16} />
              Nouvelle publication
            </Button>
          </Link>
        </div>
      </div>

      {/* Affiliation Requests (Club page) */}
      {upperType === "CLUB" && (
        <AffiliationRequestsManager
          targetType="CLUB"
          targetId={page.id}
          targetName={page.name}
          initialRequests={pendingClubRequests}
          initialSubClubs={subClubs}
          parentClub={parentClub}
        />
      )}

      {/* Affiliation Requests (Institution page) */}
      {upperType === "INSTITUTION" && pendingInstitutionRequests.length > 0 && (
        <AffiliationRequestsManager
          targetType="INSTITUTION"
          targetId={page.id}
          targetName={page.name}
          initialRequests={pendingInstitutionRequests}
          initialSubClubs={[]}
          parentClub={null}
        />
      )}

      {/* Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-white p-5 rounded-xl border border-[#E2E8F0] shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Abonnés actifs</span>
            <Users size={18} className="text-[#202A8D]" />
          </div>
          <p className="text-3xl font-black text-slate-900 dark:text-slate-100">{subCount}</p>
          <p className="text-[0.7rem] text-slate-500 dark:text-slate-400 mt-1">Destinataires directs de vos publications</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[#E2E8F0] shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Publications créées</span>
            <Newspaper size={18} className="text-[#F97316]" />
          </div>
          <p className="text-3xl font-black text-slate-900 dark:text-slate-100">{postCount}</p>
          <p className="text-[0.7rem] text-slate-500 dark:text-slate-400 mt-1">Actualités et annonces</p>
        </div>

        {upperType === "INSTITUTION" && (
          <div className="bg-white p-5 rounded-xl border border-[#E2E8F0] shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Clubs rattachés</span>
              <Users size={18} className="text-[#22C55E]" />
            </div>
            <p className="text-3xl font-black text-slate-900 dark:text-slate-100">
              {attachedClubsCount}
            </p>
            <p className="text-[0.7rem] text-slate-500 dark:text-slate-400 mt-1">Gérés de façon autonome</p>
          </div>
        )}

        {upperType === "CLUB" && (
          <div className="bg-white p-5 rounded-xl border border-[#E2E8F0] shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Clubs affiliés</span>
              <Layers size={18} className="text-indigo-600" />
            </div>
            <p className="text-3xl font-black text-slate-900 dark:text-slate-100">{subClubs.length}</p>
            <p className="text-[0.7rem] text-slate-500 dark:text-slate-400 mt-1">
              {parentClub ? `Affilié à ${parentClub.name}` : "Fonctionne comme club principal"}
            </p>
          </div>
        )}
      </div>

      {/* Recent posts */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#E2E8F0]">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">Dernières publications de la page</h2>
          <Link
            href={`/gestion/${pageType}/${slug}/publications`}
            className="text-xs font-semibold text-[#F97316] hover:underline flex items-center gap-1"
          >
            Toutes les publications <ArrowRight size={14} />
          </Link>
        </div>

        {recentPosts.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center italic">
            Aucune publication créée. Cliquez sur &quot;Nouvelle publication&quot; pour envoyer votre première annonce.
          </p>
        ) : (
          <div className="divide-y divide-[#E2E8F0]">
            {recentPosts.map((post: any) => (
              <div key={post.id} className="py-3 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">{post.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">{post.content}</p>
                </div>
                <span className="text-[0.65rem] px-2 py-0.5 rounded-full font-bold bg-[#DCFCE7] text-[#166534]">
                  {post.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
