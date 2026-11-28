import Link from "next/link";
import { CheckCircle2, ShieldCheck, ArrowRight, Users, GraduationCap, MapPin, BookOpen, Award } from "lucide-react";
import { cn } from "@/lib/utils";
import { getCountryName } from "@/lib/geo";
import { institutionTypeShortLabel } from "@/lib/institution-types";
import CountryFlag from "@/components/shared/CountryFlag";

interface InstitutionCardProps {
  institution: {
    id: string;
    name: string;
    acronym?: string | null;
    slug: string;
    logo?: string | null;
    description?: string | null;
    city?: string | null;
    country: string;
    type?: string | null;
    verificationStatus: string;
    subscriberCount: number;
    category?: { name: string } | null;
    domains?: string | null;
    programs?: string | null;
    faculties?: string | null;
    _count?: { clubs: number };
  };
  compact?: boolean;
  activeDomain?: string | null;
  activeProgram?: string | null;
}

function normalize(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export default function InstitutionCard({
  institution,
  compact,
  activeDomain,
  activeProgram,
}: InstitutionCardProps) {
  const isVerified = institution.verificationStatus === "VERIFIED";
  const isClaimed = institution.verificationStatus === "CLAIMED";

  // Registry acronym when available, otherwise derived from the name
  // (e.g., "Université de Lomé (UL)" -> "UL", "ESGIS Togo" -> "ESGIS").
  const acronym = institution.acronym
    ? institution.acronym
    : institution.name.includes("(")
    ? institution.name.match(/\(([^)]+)\)/)?.[1]
    : institution.name
        .split(" ")
        .map((w) => w[0])
        .filter((c) => c && c === c.toUpperCase())
        .slice(0, 3)
        .join("");

  // Parse domains
  let domainsList: string[] = [];
  if (institution.domains) {
    try {
      const parsed = JSON.parse(institution.domains);
      if (Array.isArray(parsed)) domainsList = parsed;
    } catch {}
  }

  // Parse programs
  let programsList: string[] = [];
  if (institution.programs) {
    try {
      const parsed = JSON.parse(institution.programs);
      if (Array.isArray(parsed)) programsList = parsed;
    } catch {}
  }

  const countryName = getCountryName(institution.country);

  // Institution type label
  const typeLabel = institutionTypeShortLabel(institution.type);

  return (
    <Link href={`/etablissements/${institution.slug}`} className="block group h-full">
      <div className="clean-card h-full flex flex-col justify-between p-5 bg-white border border-slate-200 hover:border-blue-400 hover:shadow-md transition-all duration-200 rounded-3xl">
        <div>
          {/* Header Row: Logo / Acronym + Status & Type Badges */}
          <div className="flex items-start justify-between gap-3 mb-3.5">
            <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-center font-bold text-slate-800 text-sm shrink-0 overflow-hidden shadow-2xs">
              {institution.logo ? (
                <img
                  src={institution.logo}
                  alt={institution.name}
                  className="w-full h-full object-contain p-1"
                />
              ) : (
                <span className="text-blue-700 font-extrabold text-sm tracking-tight">
                  {acronym || institution.name.substring(0, 2).toUpperCase()}
                </span>
              )}
            </div>

            {/* Badges */}
            <div className="flex items-center gap-1.5 flex-wrap justify-end">
              {typeLabel && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                  {typeLabel}
                </span>
              )}

              {isVerified ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <CheckCircle2 size={12} className="text-emerald-600" />
                  Publiée
                </span>
              ) : isClaimed ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                  <ShieldCheck size={12} className="text-blue-600" />
                  Revendiquée
                </span>
              ) : (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-50 text-slate-600 border border-slate-200">
                  En cours
                </span>
              )}
            </div>
          </div>

          {/* Title */}
          <h3 className="font-bold text-slate-900 text-base leading-snug group-hover:text-blue-600 transition-colors mb-1">
            {institution.name}
          </h3>

          {/* Location & Type info */}
          <div className="flex items-center gap-2 text-xs text-slate-500 font-medium mb-2.5 flex-wrap">
            <span className="flex items-center gap-1 text-slate-700 font-semibold">
              <CountryFlag code={institution.country} className="w-[18px] h-[13px]" />
              <span>
                {institution.city ? `${institution.city}, ` : ""}
                {countryName}
              </span>
            </span>
            <span className="text-slate-300">•</span>
            <span>{institution.category?.name || "Enseignement Supérieur"}</span>
          </div>

          {/* Description */}
          {institution.description && (
            <p
              className={`text-xs text-slate-600 leading-relaxed mb-3 ${
                compact ? "line-clamp-1" : "line-clamp-2"
              }`}
            >
              {institution.description}
            </p>
          )}

          {/* Formations & Diplômes list — shown when present */}
          {!compact && programsList.length > 0 && (
            <div className="mb-2.5">
              <div className="flex items-center gap-1 text-[11px] font-bold text-amber-700 mb-1">
                <BookOpen size={11} className="text-[#B45F2C]" />
                <span>Formations &amp; Diplômes :</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {programsList.slice(0, 3).map((prog: string) => {
                  const isMatch =
                    activeProgram &&
                    (normalize(prog).includes(normalize(activeProgram)) ||
                      (activeProgram === "licence" && normalize(prog).includes("licence")) ||
                      (activeProgram === "master" &&
                        (normalize(prog).includes("master") || normalize(prog).includes("mba"))) ||
                      (activeProgram === "ingenieur" && normalize(prog).includes("ingenieur")) ||
                      (activeProgram === "doctorat" && normalize(prog).includes("doctorat")) ||
                      (activeProgram === "bts" &&
                        (normalize(prog).includes("bts") || normalize(prog).includes("dut"))));

                  return (
                    <span
                      key={prog}
                      className={cn(
                        "text-[10px] px-2 py-0.5 rounded-md font-semibold transition-colors",
                        isMatch
                          ? "bg-amber-100 text-amber-900 ring-1 ring-amber-400 font-bold"
                          : "bg-amber-50/80 text-amber-800 border border-amber-200/60"
                      )}
                    >
                      {prog}
                    </span>
                  );
                })}
                {programsList.length > 3 && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-500 font-medium">
                    +{programsList.length - 3}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Domains / Tags — hidden in compact mode */}
          {!compact && domainsList.length > 0 && (
            <div className="mb-3">
              <div className="flex items-center gap-1 text-[11px] font-bold text-blue-700 mb-1">
                <GraduationCap size={11} className="text-blue-600" />
                <span>Domaines d&apos;études :</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {domainsList.slice(0, 3).map((d: string) => {
                  const isMatch =
                    activeDomain &&
                    (normalize(d).includes(normalize(activeDomain)) ||
                      normalize(activeDomain).includes(normalize(d)));

                  return (
                    <span
                      key={d}
                      className={cn(
                        "text-[10px] px-2 py-0.5 rounded-md font-medium transition-colors",
                        isMatch
                          ? "bg-blue-600 text-white font-bold shadow-2xs"
                          : "bg-blue-50 text-blue-700 border border-blue-200/80"
                      )}
                    >
                      {d}
                    </span>
                  );
                })}
                {domainsList.length > 3 && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-500 font-medium">
                    +{domainsList.length - 3}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Row */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 mt-2">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1 font-medium text-slate-600">
              <Users size={13} className="text-slate-400" />
              {institution.subscriberCount} abonnés
            </span>
            {institution._count?.clubs ? (
              <span className="flex items-center gap-1 text-slate-500">
                <GraduationCap size={13} className="text-slate-400" />
                {institution._count.clubs} clubs
              </span>
            ) : null}
          </div>

          <span className="text-xs font-semibold text-blue-600 inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
            Voir la fiche <ArrowRight size={13} />
          </span>
        </div>
      </div>
    </Link>
  );
}
