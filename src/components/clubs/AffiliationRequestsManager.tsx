"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Bell,
  Check,
  X,
  Building2,
  Calendar,
  Layers,
  ArrowRight,
  User,
  MessageSquare,
  ShieldCheck,
  School,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { toast } from "sonner";
import { formatDate } from "@/lib/utils";

export interface AffiliationRequestItem {
  id: string;
  sourceClubId: string;
  targetType?: "INSTITUTION" | "CLUB";
  targetClubId?: string | null;
  targetInstitutionId?: string | null;
  status: "PENDING" | "ACCEPTED" | "REJECTED" | "CANCELLED";
  message?: string | null;
  createdAt: string | Date;
  sourceClub: {
    id: string;
    name: string;
    slug: string;
    logo?: string | null;
    description?: string | null;
    subscriberCount?: number;
  };
  requestedBy: {
    firstName: string;
    lastName: string;
    email: string;
  };
}

export interface SubClubItem {
  id: string;
  name: string;
  slug: string;
  logo?: string | null;
  description?: string | null;
  subscriberCount?: number;
}

interface Props {
  targetType: "INSTITUTION" | "CLUB";
  targetId: string;
  targetName: string;
  initialRequests: AffiliationRequestItem[];
  initialSubClubs?: SubClubItem[];
  parentClub?: {
    id: string;
    name: string;
    slug: string;
    logo?: string | null;
  } | null;
}

export default function AffiliationRequestsManager({
  targetType,
  targetId,
  targetName,
  initialRequests,
  initialSubClubs = [],
  parentClub,
}: Props) {
  const [requests, setRequests] = useState<AffiliationRequestItem[]>(initialRequests);
  const [subClubs, setSubClubs] = useState<SubClubItem[]>(initialSubClubs);
  const [loadingActionId, setLoadingActionId] = useState<string | null>(null);

  const handleDecision = async (req: AffiliationRequestItem, action: "ACCEPT" | "REJECT") => {
    setLoadingActionId(req.id);
    try {
      const res = await fetch(`/api/clubs/${req.sourceClub.id}/affiliations`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId: req.id,
          action,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Une erreur est survenue");

      toast.success(data.message || (action === "ACCEPT" ? "Demande validée !" : "Demande refusée"));

      // Remove from list
      setRequests((prev) => prev.filter((r) => r.id !== req.id));

      if (action === "ACCEPT" && targetType === "CLUB") {
        setSubClubs((prev) => [
          ...prev,
          {
            id: req.sourceClub.id,
            name: req.sourceClub.name,
            slug: req.sourceClub.slug,
            logo: req.sourceClub.logo,
            description: req.sourceClub.description,
            subscriberCount: req.sourceClub.subscriberCount,
          },
        ]);
      }
    } catch (err: any) {
      toast.error(err.message || "Erreur lors de l'opération");
    } finally {
      setLoadingActionId(null);
    }
  };

  const isInstitution = targetType === "INSTITUTION";

  return (
    <div className="space-y-6">
      {/* 1. NOTIFICATION BANNER : Demandes de rattachement en attente */}
      {requests.length > 0 && (
        <div className="rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-amber-50 via-orange-50/50 to-white p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-xs animate-bounce">
                <Bell size={18} />
              </div>
              <div>
                <h3 className="text-sm font-black text-amber-950 flex items-center gap-2">
                  <span>
                    {isInstitution
                      ? "Demande(s) de rattachement à votre établissement"
                      : "Demande(s) de rattachement à votre club"}
                  </span>
                  <span className="text-xs bg-amber-200 text-amber-900 px-2 py-0.5 rounded-full font-bold">
                    {requests.length} en attente
                  </span>
                </h3>
                <p className="text-xs text-amber-800/80">
                  {isInstitution
                    ? `Des clubs étudiants demandent à être officiellement reconnus et rattachés à ${targetName}.`
                    : `D'autres clubs demandent à être officiellement affiliés à votre club ${targetName}.`}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3 pt-1">
            {requests.map((req) => (
              <div
                key={req.id}
                className="bg-white rounded-xl p-4 border border-amber-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <Avatar
                    src={req.sourceClub.logo}
                    firstName={req.sourceClub.name}
                    size="lg"
                    className="ring-2 ring-amber-200 shrink-0"
                  />
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Link
                        href={`/clubs/${req.sourceClub.slug}`}
                        target="_blank"
                        className="text-sm font-bold text-slate-900 hover:text-blue-600 transition-colors truncate"
                      >
                        {req.sourceClub.name}
                      </Link>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                        {req.sourceClub.subscriberCount || 0} abonnés
                      </span>
                      {isInstitution && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 flex items-center gap-1">
                          <School size={11} /> Demande de reconnaissance universitaire
                        </span>
                      )}
                    </div>

                    {req.sourceClub.description && (
                      <p className="text-xs text-slate-500 line-clamp-1">
                        {req.sourceClub.description}
                      </p>
                    )}

                    <div className="flex items-center gap-3 text-[11px] text-slate-400 pt-0.5">
                      <span className="flex items-center gap-1">
                        <User size={12} /> Demandé par {req.requestedBy.firstName} {req.requestedBy.lastName}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Calendar size={12} /> {formatDate(req.createdAt)}
                      </span>
                    </div>

                    {req.message && (
                      <div className="mt-2 text-xs text-slate-700 bg-amber-50/70 p-2.5 rounded-lg border border-amber-100 flex items-start gap-2">
                        <MessageSquare size={13} className="text-amber-600 shrink-0 mt-0.5" />
                        <span className="italic">&quot;{req.message}&quot;</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Validation Actions */}
                <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                  <Button
                    size="sm"
                    variant="primary"
                    disabled={loadingActionId === req.id}
                    loading={loadingActionId === req.id}
                    onClick={() => handleDecision(req, "ACCEPT")}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 text-xs shadow-xs"
                  >
                    <Check size={14} />
                    Valider le rattachement
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={loadingActionId === req.id}
                    onClick={() => handleDecision(req, "REJECT")}
                    className="text-rose-600 border-rose-200 hover:bg-rose-50 hover:text-rose-700 text-xs gap-1"
                  >
                    <X size={14} />
                    Refuser
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. Affiliation status: Si le club est lui-même rattaché à un parent */}
      {!isInstitution && parentClub && (
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2.5">
            <ShieldCheck size={16} className="text-blue-600" />
            <div>
              <span className="font-semibold text-slate-800">
                Club affilié à :{" "}
                <Link
                  href={`/clubs/${parentClub.slug}`}
                  target="_blank"
                  className="text-blue-600 font-bold hover:underline"
                >
                  {parentClub.name}
                </Link>
              </span>
              <p className="text-[11px] text-slate-500">
                Ce club est placé sous la supervision de ce club principal.
              </p>
            </div>
          </div>
          <Link href={`/dashboard/mes-clubs/${targetId}/parametres`}>
            <Button variant="outline" size="sm" className="text-xs h-8">
              Gérer l&apos;affiliation
            </Button>
          </Link>
        </div>
      )}

      {/* 3. LISTE DES CLUBS RATTACHÉS (pour Club) */}
      {!isInstitution && subClubs.length > 0 && (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Layers size={18} className="text-indigo-600" />
                Clubs affiliés à {targetName} ({subClubs.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Clubs secondaires ou divisions affiliés fonctionnant sous l&apos;égide de votre club.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {subClubs.map((sub) => (
              <div
                key={sub.id}
                className="p-3.5 rounded-xl border border-slate-200 hover:border-indigo-300 bg-white transition-all shadow-2xs space-y-2"
              >
                <div className="flex items-center gap-2.5">
                  <Avatar src={sub.logo} firstName={sub.name} size="sm" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{sub.name}</p>
                    <p className="text-[10px] text-slate-400">
                      {sub.subscriberCount || 0} abonnés
                    </p>
                  </div>
                </div>
                {sub.description && (
                  <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                    {sub.description}
                  </p>
                )}
                <div className="pt-1 flex justify-end">
                  <Link href={`/clubs/${sub.slug}`} target="_blank">
                    <span className="text-[11px] text-indigo-600 font-semibold hover:underline flex items-center gap-1">
                      Voir la page <ArrowRight size={11} />
                    </span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
