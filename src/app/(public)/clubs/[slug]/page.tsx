import { notFound } from "next/navigation";
import Link from "next/link";
import { ApiError } from "@/lib/api/config";
import { clubsApi, postsApi, subscriptionsApi } from "@/lib/api/endpoints";
import type { Club, Institution } from "@/lib/api/types";
import { auth } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import SubscribeButton from "@/components/shared/SubscribeButton";
import EntityLogo from "@/components/shared/EntityLogo";
import ClaimPageButton from "@/components/claims/ClaimPageButton";
import PostCard from "@/components/posts/PostCard";
import { Users, MapPin, Mail, Phone, Globe, ExternalLink, GraduationCap, Shield, Clock, Calendar, Award, Building, Sparkles } from "lucide-react";

interface PageProps {
  params: Promise<{ slug: string }>;
}

type ClubInstitution = Pick<Institution, "id" | "name" | "slug" | "logo"> & {
  city?: string | null;
};

type ClubDetail = Omit<Club, "institution"> & {
  institution?: ClubInstitution | null;
  _count: { subscriptions: number };
};

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;

  try {
    const { club } = await clubsApi.get(slug);
    return {
      title: `${club.name} | GOULCOMMUNITY`,
      description: club.description || undefined,
    };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return { title: "Club introuvable" };
    }
    throw error;
  }
}

export default async function ClubDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const session = await auth();
  const userId = session?.user?.id;

  const payload = await clubsApi.get(slug).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  });

  const apiClub = payload.club;

  // The public profile used to be restricted to active clubs.
  if (!apiClub.isActive) notFound();

  let isSubscribed = false;
  if (userId) {
    isSubscribed = await subscriptionsApi.isFollowing("CLUB", apiClub.id);
  }

  const { posts } = await postsApi.byPage("CLUB", apiClub.id, { per_page: 10 });

  // Keep the legacy Prisma `_count` shape used by the JSX.
  const club: ClubDetail = {
    ...apiClub,
    _count: { subscriptions: apiClub.subscriberCount },
  };

  const categoryColor = club.category?.color || "#B45F2C";

  let socialLinks: any = {};
  if (club.socialLinks) {
    try {
      socialLinks = typeof club.socialLinks === "string" ? JSON.parse(club.socialLinks) : club.socialLinks;
    } catch {}
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Cover Header — la bannière masque son débordement, pas le logo :
          celui-ci est donc placé à côté, dans un parent qui ne le rogne pas. */}
      <div className="relative mb-16">
        <div
          className="rounded-2xl h-44 md:h-56 overflow-hidden flex items-end shadow-sm"
          style={{
            backgroundImage: club.coverImage ? `url(${club.coverImage})` : undefined,
            backgroundSize: "cover",
            backgroundPosition: "center",
            background: !club.coverImage
              ? `linear-gradient(135deg, ${categoryColor}33 0%, #202A8D 100%)`
              : undefined,
          }}
        >
          <div className="absolute top-4 right-4 flex gap-2">
            {club.isOfficial && (
              <Badge variant="verified" className="gap-1">
                <Shield size={12} /> Club Officiel
              </Badge>
            )}
          </div>
        </div>

        <div className="absolute -bottom-10 md:-bottom-14 left-6 md:left-10 flex items-end gap-4">
          <EntityLogo
            src={club.logo}
            alt={club.name}
            fallback={club.name}
            className="w-20 h-20 md:w-28 md:h-28 rounded-2xl border-4 border-white shadow-xl bg-gradient-to-br from-[#2A379B] to-[#202A8D]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              {club.category && (
                <span className="text-sm font-semibold" style={{ color: categoryColor }}>
                  {club.category.name}
                </span>
              )}
              <h1 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white mt-1">
                {club.name}
              </h1>

              <div className="mt-2">
                <ClaimPageButton pageType="CLUB" pageId={club.id} pageName={club.name} />
              </div>
              {club.motto && (
                <p className="text-xs italic text-[#B45F2C] dark:text-[#e08a52] font-semibold mt-1">
                  « {club.motto} »
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2.5 mt-2">
                {club.foundedYear && (
                  <span className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
                    <Calendar size={12} className="text-slate-400" /> Fondé en {club.foundedYear}
                  </span>
                )}
                {club.registrationNumber && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200">
                    Agrément n° {club.registrationNumber}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3 mt-1.5">
                {club.institution && (
                  <Link
                    href={`/etablissements/${club.institution.slug}`}
                    className="inline-flex items-center gap-1.5 text-xs text-[#202A8D] dark:text-[#a9b2ee] hover:text-[#B45F2C] dark:text-[#e08a52] font-medium"
                  >
                    <GraduationCap size={15} />
                    {club.institution.name}
                  </Link>
                )}
                {club.parentClub && (
                  <Link
                    href={`/clubs/${club.parentClub.slug}`}
                    className="inline-flex items-center gap-1.5 text-xs px-2.5 py-0.5 rounded-full font-bold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 transition-colors"
                  >
                    <span>Affilié à : {club.parentClub.name}</span>
                  </Link>
                )}
              </div>
            </div>
            <SubscribeButton
              pageType="CLUB"
              pageId={club.id}
              initialSubscribed={isSubscribed}
            />
          </div>

          {club.description && (
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              {club.description}
            </p>
          )}

          {club.longDescription && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Présentation détaillée</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-slate-600 dark:text-slate-400 whitespace-pre-line leading-relaxed">
                  {club.longDescription}
                </p>
              </CardContent>
            </Card>
          )}

          {/* Vie Associative & Fonctionnement */}
          {(club.meetingPlace || club.meetingSchedule || club.membershipFee || club.targetAudience) && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Sparkles size={16} className="text-[#B45F2C]" />
                  Fonctionnement &amp; Vie du Club
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  {club.meetingPlace && (
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                      <p className="font-bold text-slate-500 uppercase text-[10px] flex items-center gap-1">
                        <Building size={12} className="text-blue-600" /> Local &amp; Lieu de réunion
                      </p>
                      <p className="font-semibold text-slate-800">{club.meetingPlace}</p>
                    </div>
                  )}

                  {club.meetingSchedule && (
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                      <p className="font-bold text-slate-500 uppercase text-[10px] flex items-center gap-1">
                        <Clock size={12} className="text-emerald-600" /> Rencontres &amp; Horaires
                      </p>
                      <p className="font-semibold text-slate-800">{club.meetingSchedule}</p>
                    </div>
                  )}

                  {club.membershipFee && (
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                      <p className="font-bold text-slate-500 uppercase text-[10px] flex items-center gap-1">
                        <Award size={12} className="text-amber-600" /> Cotisation / Adhésion
                      </p>
                      <p className="font-semibold text-slate-800">{club.membershipFee}</p>
                    </div>
                  )}

                  {club.targetAudience && (
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                      <p className="font-bold text-slate-500 uppercase text-[10px] flex items-center gap-1">
                        <Users size={12} className="text-purple-600" /> Public Cible
                      </p>
                      <p className="font-semibold text-slate-800">{club.targetAudience}</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {club.subClubs && club.subClubs.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <span>Clubs &amp; sections affiliés</span>
                  <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full font-bold">
                    {club.subClubs.length}
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {club.subClubs.map((sub: any) => (
                    <Link
                      key={sub.id}
                      href={`/clubs/${sub.slug}`}
                      className="p-3.5 rounded-xl border border-slate-200 hover:border-indigo-400 hover:shadow-xs bg-slate-50/50 transition-all block group"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 shadow-2xs overflow-hidden flex items-center justify-center font-bold text-xs text-indigo-700 shrink-0">
                          {sub.logo ? (
                            <img src={sub.logo} alt={sub.name} className="w-full h-full object-cover" />
                          ) : (
                            sub.name.charAt(0)
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 group-hover:text-indigo-600 truncate transition-colors">
                            {sub.name}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            {sub.subscriberCount || 0} abonnés
                          </p>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4">
              Publications du club
            </h2>
            {posts.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-xl border border-[#E2E8F0]">
                <p className="text-sm text-slate-500 dark:text-slate-400">Aucune publication pour le moment.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {posts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post as any}
                    sourceName={club.name}
                    sourceLogo={club.logo}
                    sourceSlug={club.slug}
                    isRead={true}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center p-3 bg-[#F8FAFC] rounded-lg">
                <div className="text-2xl font-black text-[#202A8D] dark:text-[#a9b2ee]">
                  {club._count.subscriptions}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Membres abonnés</div>
              </div>
            </CardContent>
          </Card>

          {club.institution && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Établissement de rattachement</CardTitle>
              </CardHeader>
              <CardContent>
                <Link
                  href={`/etablissements/${club.institution.slug}`}
                  className="flex items-center gap-3 p-2 rounded-lg hover:bg-[#F8FAFC] transition-colors"
                >
                  {club.institution.logo ? (
                    <img
                      src={club.institution.logo}
                      alt={club.institution.name}
                      className="w-10 h-10 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-lg bg-[#202A8D] flex items-center justify-center text-white font-bold">
                      {club.institution.name.charAt(0)}
                    </div>
                  )}
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {club.institution.name}
                    </p>
                    {club.institution.city && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                        <MapPin size={11} /> {club.institution.city}
                      </p>
                    )}
                  </div>
                </Link>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Contact &amp; Réseaux</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {club.email && (
                <div className="flex items-center gap-2 text-sm">
                  <Mail size={15} className="text-slate-500 dark:text-slate-400 shrink-0" />
                  <a href={`mailto:${club.email}`} className="text-slate-600 dark:text-slate-400 hover:text-[#B45F2C] dark:text-[#e08a52] break-all">
                    {club.email}
                  </a>
                </div>
              )}
              {club.phone && (
                <div className="flex items-center gap-2 text-sm">
                  <Phone size={15} className="text-slate-500 dark:text-slate-400 shrink-0" />
                  <a href={`tel:${club.phone}`} className="text-slate-600 dark:text-slate-400 hover:text-[#B45F2C] dark:text-[#e08a52]">
                    {club.phone}
                  </a>
                </div>
              )}
              {club.website && (
                <div className="flex items-center gap-2 text-sm">
                  <Globe size={15} className="text-slate-500 dark:text-slate-400 shrink-0" />
                  <a href={club.website} target="_blank" rel="noreferrer" className="text-[#3B82F6] hover:underline flex items-center gap-1">
                    Site web <ExternalLink size={11} />
                  </a>
                </div>
              )}

              {/* Réseaux Sociaux & Canaux */}
              {(socialLinks.facebook || socialLinks.linkedin || socialLinks.instagram || socialLinks.whatsapp) && (
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Réseaux &amp; Canaux :
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {socialLinks.facebook && (
                      <a
                        href={socialLinks.facebook}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 transition-colors flex items-center gap-1"
                      >
                        Facebook <ExternalLink size={10} />
                      </a>
                    )}
                    {socialLinks.linkedin && (
                      <a
                        href={socialLinks.linkedin}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100 transition-colors flex items-center gap-1"
                      >
                        LinkedIn <ExternalLink size={10} />
                      </a>
                    )}
                    {socialLinks.instagram && (
                      <a
                        href={socialLinks.instagram}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100 transition-colors flex items-center gap-1"
                      >
                        Instagram <ExternalLink size={10} />
                      </a>
                    )}
                    {socialLinks.whatsapp && (
                      <a
                        href={socialLinks.whatsapp}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold hover:bg-emerald-100 transition-colors flex items-center gap-1"
                      >
                        WhatsApp <ExternalLink size={10} />
                      </a>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
