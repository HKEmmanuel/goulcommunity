import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Globe,
  Mail,
  MapPin,
  Phone,
  Users,
  GraduationCap,
  ExternalLink,
  BookOpen,
  CheckCircle,
  Shield,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Award,
  Building2,
  Calendar,
  Share2,
} from "lucide-react";
import { ApiError } from "@/lib/api/config";
import { institutionsApi, postsApi, subscriptionsApi } from "@/lib/api/endpoints";
import type { Club, Institution } from "@/lib/api/types";
import { auth } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { VERIFICATION_STATUS_LABELS } from "@/lib/utils";
import { institutionTypeLabel } from "@/lib/institution-types";
import { getCountry } from "@/lib/geo";
import CountryFlag from "@/components/shared/CountryFlag";
import SubscribeButton from "@/components/shared/SubscribeButton";
import ClaimPageButton from "@/components/claims/ClaimPageButton";
import ClubCard from "@/components/clubs/ClubCard";
import PostCard from "@/components/posts/PostCard";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;

  try {
    const { institution } = await institutionsApi.get(slug);
    return {
      title: `${institution.name} | GOULCOMMUNITY Togo`,
      description: institution.description || undefined,
    };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return { title: "Établissement introuvable" };
    }
    throw error;
  }
}

export default async function InstitutionDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const session = await auth();
  const userId = session?.user?.id;

  const payload = await institutionsApi.get(slug).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  });

  const apiInstitution = payload.institution;

  // The public profile used to be restricted to active institutions.
  if (!apiInstitution.isActive) notFound();

  // Check subscription status
  let isSubscribed = false;
  if (userId) {
    isSubscribed = await subscriptionsApi.isFollowing("INSTITUTION", apiInstitution.id);
  }

  // Recent posts
  const { posts } = await postsApi.byPage("INSTITUTION", apiInstitution.id, { per_page: 5 });

  // The API returns the active clubs under `clubs`; keep the previous Prisma
  // shape (`clubs` + `_count`) so the JSX stays unchanged.
  const allClubs = (apiInstitution as Institution & { clubs?: Club[] }).clubs ?? [];
  const institutionClubs = [...allClubs]
    .sort((a, b) => b.subscriberCount - a.subscriberCount)
    .slice(0, 6);

  const institution = {
    ...apiInstitution,
    clubs: institutionClubs,
    _count: {
      subscriptions: apiInstitution.subscriberCount,
      clubs: allClubs.length,
    },
  };

  const programs = institution.programs ? JSON.parse(institution.programs as string) : [];
  const domains = institution.domains ? JSON.parse(institution.domains as string) : [];
  const vStatus = VERIFICATION_STATUS_LABELS[institution.verificationStatus] || "Inconnu";
  const isVerified = institution.verificationStatus === "VERIFIED";

  let socialLinks: any = {};
  if (institution.socialLinks) {
    try {
      socialLinks = JSON.parse(institution.socialLinks);
    } catch {}
  }

  // Country label: the reference list gives the French name; the registry name
  // is used for territories it does not cover. Never hard-code a country.
  const countryLabel =
    getCountry(institution.country)?.name ??
    institution.countryName ??
    institution.country ??
    "";

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Cover Header Banner — le logo est placé hors du conteneur qui masque
          le débordement, sinon il est rogné en bas. */}
      <div className="relative mb-16">
        <div className="rounded-3xl bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#2A379B] h-48 md:h-64 overflow-hidden p-6 shadow-xl border border-slate-800">
          <div
            className="absolute inset-0 opacity-15"
            style={{
              backgroundImage: `radial-gradient(circle at 30% 50%, #B45F2C 0%, transparent 60%)`,
            }}
          />

          {/* Verification Status Pill */}
          <div className="absolute top-4 right-4 z-10">
            <Badge
              variant={isVerified ? "verified" : "unverified"}
              className="gap-1.5 py-1 px-3 bg-white/90 backdrop-blur-md shadow-xs text-xs font-bold"
            >
              {isVerified && <ShieldCheck size={14} className="text-blue-600" />}
              {vStatus}
            </Badge>
          </div>
        </div>

        {/* Floating Logo */}
        <div className="absolute -bottom-12 md:-bottom-16 left-6 md:left-10 flex items-end gap-4 z-20">
          <div className="w-24 h-24 md:w-32 md:h-32 rounded-3xl border-4 border-white shadow-[0_10px_30px_rgba(15,23,42,0.15)] bg-white flex items-center justify-center overflow-hidden shrink-0">
            {institution.logo ? (
              <img
                src={institution.logo}
                alt={institution.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#0F172A] to-[#202A8D] flex items-center justify-center text-white font-black text-3xl md:text-4xl">
                {institution.name.charAt(0)}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-4">
        {/* Main Column */}
        <div className="lg:col-span-8 space-y-8">
          {/* Identity & Subscribe */}
          <div className="card-modern p-6 md:p-8 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div>
                {institution.category && (
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#B45F2C]">
                    {institution.category.name}
                  </span>
                )}
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">
                  {institution.name}
                </h1>

                <div className="mt-2">
                  <ClaimPageButton
                    pageType="INSTITUTION"
                    pageId={institution.id}
                    pageName={institution.name}
                  />
                </div>
                {institution.motto && (
                  <p className="text-xs italic text-blue-800 font-semibold mt-1">
                    « {institution.motto} »
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  {institution.type && (
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                      {institutionTypeLabel(institution.type) ?? institution.type}
                    </span>
                  )}
                  {institution.foundedYear && (
                    <span className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
                      <Calendar size={12} className="text-slate-400" /> Fondée en {institution.foundedYear}
                    </span>
                  )}
                  {(institution.city || countryLabel) && (
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                      <MapPin size={13} className="text-[#B45F2C]" />
                      <span>
                        {institution.city}
                        {institution.city && countryLabel ? ", " : ""}
                        {countryLabel ? (
                          <>
                            <CountryFlag
                              code={institution.country}
                              className="w-[15px] h-[11px] align-[-1px]"
                            />{" "}
                            {countryLabel}
                          </>
                        ) : null}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <SubscribeButton
                pageType="INSTITUTION"
                pageId={institution.id}
                initialSubscribed={isSubscribed}
                size="lg"
              />
            </div>

            {institution.description && (
              <p className="text-sm text-slate-600 leading-relaxed pt-2 border-t border-slate-100">
                {institution.description}
              </p>
            )}
          </div>

          {/* Formations & Domaines */}
          {(programs.length > 0 || domains.length > 0) && (
            <div className="card-modern p-6 md:p-8 space-y-6">
              {programs.length > 0 && (
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 mb-3 flex items-center gap-2">
                    <BookOpen size={16} className="text-[#B45F2C]" /> Formations &amp; Diplômes
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {programs.map((p: string) => (
                      <span
                        key={p}
                        className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 border border-slate-200/80"
                      >
                        {p}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {domains.length > 0 && (
                <div className="pt-4 border-t border-slate-100">
                  <h3 className="text-sm font-extrabold text-slate-900 mb-3 flex items-center gap-2">
                    <GraduationCap size={16} className="text-[#2A379B]" /> Domaines d&apos;Études
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {domains.map((d: string) => (
                      <span
                        key={d}
                        className="text-xs font-bold px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 border border-blue-200/80"
                      >
                        {d}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Facultés, Écoles & Départements */}
          {institution.faculties && (
            <div className="card-modern p-6 md:p-8 space-y-3">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <Building2 size={16} className="text-indigo-600" />
                Facultés, Écoles &amp; Départements
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                {institution.faculties
                  .split(/[\n,]+/)
                  .map((f) => f.trim())
                  .filter(Boolean)
                  .map((fac, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs font-semibold text-slate-800 flex items-center gap-2"
                    >
                      <span className="w-2 h-2 rounded-full bg-indigo-500 shrink-0" />
                      <span>{fac}</span>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* Accréditations & Campus */}
          {(institution.accreditations || institution.campusList) && (
            <div className="card-modern p-6 md:p-8 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {institution.accreditations && (
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                      <Award size={14} className="text-emerald-600" /> Accréditations &amp; Labels
                    </h4>
                    <p className="text-xs font-semibold text-slate-800 bg-emerald-50/60 p-3 rounded-xl border border-emerald-100">
                      {institution.accreditations}
                    </p>
                  </div>
                )}

                {institution.campusList && (
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                      <MapPin size={14} className="text-blue-600" /> Campus &amp; Annexes
                    </h4>
                    <p className="text-xs font-semibold text-slate-800 bg-blue-50/60 p-3 rounded-xl border border-blue-100">
                      {institution.campusList}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black text-slate-900">
                Publications &amp; Annonces Officielles
              </h2>
              <span className="text-xs text-slate-400 font-semibold">
                {posts.length} publication(s)
              </span>
            </div>

            {posts.length === 0 ? (
              <div className="card-modern p-8 text-center text-slate-500 text-xs">
                Aucune publication récente pour cet établissement.
              </div>
            ) : (
              <div className="space-y-4">
                {posts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post as any}
                    sourceName={institution.name}
                    sourceLogo={institution.logo}
                    sourceSlug={institution.slug}
                    isRead={true}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="lg:col-span-4 space-y-6">
          {/* Key Metrics */}
          <div className="card-modern p-6 bg-gradient-to-br from-slate-50 to-white">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">
              Indicateurs de Campus
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 bg-white rounded-2xl border border-slate-200/80 shadow-2xs text-center">
                <div className="text-2xl font-black text-slate-900">
                  {institution._count.subscriptions}
                </div>
                <div className="text-[0.7rem] font-bold text-slate-400 mt-0.5">Abonnés</div>
              </div>

              <div className="p-3.5 bg-white rounded-2xl border border-slate-200/80 shadow-2xs text-center">
                <div className="text-2xl font-black text-slate-900">
                  {institution._count.clubs}
                </div>
                <div className="text-[0.7rem] font-bold text-slate-400 mt-0.5">Clubs &amp; Assos</div>
              </div>
            </div>
          </div>

          {/* Contact Details */}
          <div className="card-modern p-6 space-y-4">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Coordonnées &amp; Accès
            </h3>

            <div className="space-y-3 text-xs">
              {institution.address && (
                <div className="flex items-start gap-2.5">
                  <MapPin size={15} className="text-[#B45F2C] mt-0.5 shrink-0" />
                  <span className="text-slate-600 leading-relaxed">{institution.address}</span>
                </div>
              )}
              {institution.phone && (
                <div className="flex items-center gap-2.5">
                  <Phone size={15} className="text-slate-400 shrink-0" />
                  <a href={`tel:${institution.phone}`} className="text-slate-700 font-semibold hover:text-[#B45F2C]">
                    {institution.phone}
                  </a>
                </div>
              )}
              {institution.email && (
                <div className="flex items-center gap-2.5">
                  <Mail size={15} className="text-slate-400 shrink-0" />
                  <a href={`mailto:${institution.email}`} className="text-slate-700 hover:text-[#B45F2C] break-all">
                    {institution.email}
                  </a>
                </div>
              )}
              {institution.website && (
                <div className="flex items-center gap-2.5 pt-1">
                  <Globe size={15} className="text-[#2A379B] shrink-0" />
                  <a
                    href={institution.website}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#2A379B] font-bold hover:underline flex items-center gap-1"
                  >
                    Site internet officiel <ExternalLink size={12} />
                  </a>
                </div>
              )}

              {/* Réseaux Sociaux */}
              {(socialLinks.facebook || socialLinks.linkedin || socialLinks.twitter) && (
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Suivre sur les réseaux :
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
                    {socialLinks.twitter && (
                      <a
                        href={socialLinks.twitter}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200 transition-colors flex items-center gap-1"
                      >
                        X (Twitter) <ExternalLink size={10} />
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Associated Clubs */}
          {institution.clubs.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Users size={14} className="text-[#B45F2C]" /> Clubs Associés
                </h3>
                <Link
                  href={`/clubs?institution=${institution.slug}`}
                  className="text-xs font-bold text-[#B45F2C] hover:underline"
                >
                  Voir tous ({institution._count.clubs})
                </Link>
              </div>

              <div className="space-y-3">
                {institution.clubs.map((club) => (
                  <ClubCard key={club.id} club={club as any} compact />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
