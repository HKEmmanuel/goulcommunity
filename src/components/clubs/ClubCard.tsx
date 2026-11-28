import Link from "next/link";
import { Users, ArrowRight, ShieldCheck, MapPin } from "lucide-react";
import { getCountryName } from "@/lib/geo";
import CountryFlag from "@/components/shared/CountryFlag";

interface ClubCardProps {
  club: {
    id: string;
    name: string;
    slug: string;
    logo?: string | null;
    description?: string | null;
    isOfficial: boolean;
    verificationStatus: string;
    subscriberCount: number;
    country?: string | null;
    city?: string | null;
    category?: { name: string; color?: string | null } | null;
    institution?: { name: string; slug: string; city?: string | null; country?: string | null } | null;
  };
  compact?: boolean;
}

export default function ClubCard({ club, compact }: ClubCardProps) {
  const categoryColor = club.category?.color || "#2563eb";
  const countryCode = club.country || club.institution?.country;
  const city = club.city || club.institution?.city;

  return (
    <Link href={`/clubs/${club.slug}`} className="block group h-full">
      <div className="clean-card h-full flex flex-col justify-between p-5 bg-white border border-slate-200 hover:border-blue-400 hover:shadow-md transition-all duration-200">
        <div>
          {/* Header Row: Logo / Icon + Badges */}
          <div className="flex items-start justify-between gap-3 mb-3.5">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center font-bold text-white text-base shrink-0 overflow-hidden shadow-2xs"
              style={{ backgroundColor: categoryColor }}
            >
              {club.logo ? (
                <img
                  src={club.logo}
                  alt={club.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                club.name.charAt(0)
              )}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap justify-end">
              {club.isOfficial && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                  <ShieldCheck size={11} /> Officiel
                </span>
              )}
              {club.category && (
                <span
                  className="text-[11px] font-medium px-2.5 py-0.5 rounded-full"
                  style={{
                    backgroundColor: `${categoryColor}15`,
                    color: categoryColor,
                  }}
                >
                  {club.category.name}
                </span>
              )}
            </div>
          </div>

          {/* Title */}
          <h3 className="font-bold text-slate-900 text-base leading-snug group-hover:text-blue-600 transition-colors mb-1">
            {club.name}
          </h3>

          {/* Location & Institution affiliation */}
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium mb-2.5 flex-wrap">
            {club.institution && (
              <span className="text-slate-600 font-semibold truncate">
                {club.institution.name}
              </span>
            )}
            {club.institution && (countryCode || city) && (
              <span className="text-slate-300">•</span>
            )}
            {countryCode ? (
              <span className="flex items-center gap-1 text-slate-700 font-semibold">
                <CountryFlag code={countryCode} className="w-[18px] h-[13px]" />
                <span>{city ? `${city}, ` : ""}{getCountryName(countryCode)}</span>
              </span>
            ) : city ? (
              <span className="flex items-center gap-1 text-slate-600">
                <MapPin size={11} className="text-slate-400" />
                <span>{city}</span>
              </span>
            ) : null}
          </div>

          {/* Description */}
          {!compact && club.description && (
            <p className="text-xs text-slate-600 leading-relaxed line-clamp-2 mb-3">
              {club.description}
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 mt-2">
          <span className="flex items-center gap-1 font-medium text-slate-600">
            <Users size={13} className="text-slate-400" />
            {club.subscriberCount} abonnés
          </span>

          <span className="text-xs font-semibold text-blue-600 inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
            Découvrir <ArrowRight size={13} />
          </span>
        </div>
      </div>
    </Link>
  );
}
