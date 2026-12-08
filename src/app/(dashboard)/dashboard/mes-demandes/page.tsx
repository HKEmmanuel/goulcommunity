"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldCheck, Clock, CheckCircle2, XCircle, ArrowRight } from "lucide-react";

interface Claim {
  id: string;
  pageType: "CLUB" | "INSTITUTION";
  pageId: string;
  pageName: string | null;
  pageSlug: string | null;
  requestedRole: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  rejectionReason: string | null;
  createdAt: string;
}

const STATUS = {
  PENDING: {
    label: "En attente",
    icon: Clock,
    className: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/30",
  },
  APPROVED: {
    label: "Approuvée",
    icon: CheckCircle2,
    className: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/30",
  },
  REJECTED: {
    label: "Refusée",
    icon: XCircle,
    className: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:border-rose-500/30",
  },
} as const;

const ROLE_LABELS: Record<string, string> = {
  CLUB_PRESIDENT: "Président(e) de club",
  CLUB_VICE_PRESIDENT: "Vice-président(e)",
  CLUB_SECRETARY: "Secrétaire général(e)",
  CLUB_TREASURER: "Trésorier(ère)",
  CLUB_COMMUNICATION: "Chargé(e) de communication",
  CLUB_MODERATOR: "Modérateur(trice)",
  INSTITUTION_OWNER: "Responsable d'établissement",
  INSTITUTION_MANAGER: "Gestionnaire",
  INSTITUTION_STUDENT_AFFAIRS: "Vie étudiante",
  INSTITUTION_COMMUNICATION: "Communication",
};

export default function MesDemandesPage() {
  const [claims, setClaims] = useState<Claim[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/claims/mine")
      .then((response) => response.json())
      .then((data) => setClaims(data.claims ?? []))
      .catch(() => setClaims([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-3xl space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
          <ShieldCheck size={22} className="text-blue-700 dark:text-blue-300" />
          Mes demandes de page
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Demandes de gestion d&apos;un club ou d&apos;un établissement. Un administrateur
          vérifie chaque demande avant d&apos;accorder le rôle.
        </p>
      </header>

      {loading && (
        <div className="h-32 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
      )}

      {!loading && claims.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            Aucune demande pour le moment
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Ouvrez la fiche de votre club ou de votre établissement, puis cliquez sur
            «&nbsp;Je représente cette page&nbsp;».
          </p>
          <Link
            href="/clubs"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 dark:text-blue-300 hover:underline"
          >
            Parcourir les clubs
            <ArrowRight size={13} />
          </Link>
        </div>
      )}

      {claims.map((claim) => {
        const status = STATUS[claim.status];
        const Icon = status.icon;

        return (
          <article
            key={claim.id}
            className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0f172a] p-4 space-y-2"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-bold text-slate-900 dark:text-white truncate">
                  {claim.pageName ?? claim.pageId}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {ROLE_LABELS[claim.requestedRole] ?? claim.requestedRole} ·{" "}
                  {claim.pageType === "CLUB" ? "Club" : "Établissement"}
                </p>
              </div>
              <span
                className={`shrink-0 inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full border ${status.className}`}
              >
                <Icon size={11} />
                {status.label}
              </span>
            </div>

            <p className="text-[11px] text-slate-400">
              Déposée le {new Date(claim.createdAt).toLocaleDateString("fr-FR")}
            </p>

            {claim.status === "REJECTED" && claim.rejectionReason && (
              <p className="text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 rounded-lg p-2.5">
                Motif : {claim.rejectionReason}
              </p>
            )}

            {claim.status === "APPROVED" && claim.pageSlug && (
              <Link
                href={`/${claim.pageType === "CLUB" ? "clubs" : "etablissements"}/${claim.pageSlug}`}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 dark:text-blue-300 hover:underline"
              >
                Ouvrir la page
                <ArrowRight size={12} />
              </Link>
            )}
          </article>
        );
      })}
    </div>
  );
}
