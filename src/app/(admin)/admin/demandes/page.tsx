"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Check, X, Inbox, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

interface Claim {
  id: string;
  pageType: "CLUB" | "INSTITUTION";
  pageId: string;
  pageName: string | null;
  pageSlug: string | null;
  requestedRole: string;
  jobTitle: string | null;
  motivation: string | null;
  proofUrl: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
  rejectionReason: string | null;
  createdAt: string;
  requester: { id: string; fullName: string; email: string; username: string } | null;
}

const ROLE_LABELS: Record<string, string> = {
  CLUB_PRESIDENT: "Président(e) de club",
  CLUB_VICE_PRESIDENT: "Vice-président(e)",
  CLUB_SECRETARY: "Secrétaire général(e)",
  CLUB_TREASURER: "Trésorier(ère)",
  CLUB_COMMUNICATION: "Chargé(e) de communication",
  CLUB_MODERATOR: "Modérateur(trice)",
  CLUB_MEMBER: "Membre",
  CLUB_MANAGER: "Gestionnaire de club",
  INSTITUTION_OWNER: "Responsable d'établissement",
  INSTITUTION_MANAGER: "Gestionnaire",
  INSTITUTION_STUDENT_AFFAIRS: "Vie étudiante",
  INSTITUTION_COMMUNICATION: "Communication",
};

const TABS = [
  { key: "PENDING", label: "En attente" },
  { key: "APPROVED", label: "Approuvées" },
  { key: "REJECTED", label: "Refusées" },
  { key: "ALL", label: "Toutes" },
] as const;

export default function AdminDemandesPage() {
  const [claims, setClaims] = useState<Claim[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("PENDING");
  const [busy, setBusy] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<Claim | null>(null);
  const [reason, setReason] = useState("");

  const load = useCallback(async (status: string) => {
    setLoading(true);
    try {
      const response = await fetch(`/api/admin/claims?status=${status}`);
      const data = await response.json().catch(() => ({}));
      setClaims(data.claims ?? []);
    } catch {
      setClaims([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(tab);
  }, [tab, load]);

  const decide = async (claim: Claim, decision: "APPROVED" | "REJECTED", rejectionReason?: string) => {
    setBusy(claim.id);

    try {
      const response = await fetch(`/api/admin/claims/${claim.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, rejectionReason: rejectionReason ?? null }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Décision impossible.");
      }

      toast.success(decision === "APPROVED" ? "Rôle accordé." : "Demande refusée.");
      setRejecting(null);
      setReason("");
      await load(tab);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Décision impossible.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">
          Demandes de page
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Vérifiez qui représente un club ou un établissement avant d&apos;accorder le rôle.
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
              tab === item.key
                ? "bg-blue-700 text-white border-blue-700"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-300"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading && <div className="h-32 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />}

      {!loading && claims.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center space-y-2">
          <Inbox size={26} className="mx-auto text-slate-400" />
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            Aucune demande dans cette catégorie
          </p>
        </div>
      )}

      {claims.map((claim) => (
        <article
          key={claim.id}
          className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0f172a] p-4 space-y-3"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-bold text-slate-900 dark:text-white">{claim.pageName ?? claim.pageId}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {ROLE_LABELS[claim.requestedRole] ?? claim.requestedRole}
                {claim.jobTitle ? ` · « ${claim.jobTitle} »` : ""}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                {claim.requester?.fullName} · {claim.requester?.email} · déposée le{" "}
                {new Date(claim.createdAt).toLocaleDateString("fr-FR")}
              </p>
            </div>

            {claim.status === "PENDING" ? (
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  type="button"
                  size="sm"
                  className="gap-1.5"
                  loading={busy === claim.id}
                  onClick={() => decide(claim, "APPROVED")}
                >
                  <Check size={13} />
                  Approuver
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="gap-1.5"
                  onClick={() => {
                    setRejecting(claim);
                    setReason("");
                  }}
                >
                  <X size={13} />
                  Refuser
                </Button>
              </div>
            ) : (
              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                {claim.status === "APPROVED" ? "Approuvée" : "Refusée"}
              </span>
            )}
          </div>

          {claim.motivation && (
            <p className="text-xs text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/60 rounded-lg p-2.5">
              {claim.motivation}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3 text-[11px]">
            {claim.proofUrl && (
              <a
                href={claim.proofUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-bold text-blue-700 dark:text-blue-300 hover:underline"
              >
                Justificatif
                <ExternalLink size={11} />
              </a>
            )}
            {claim.pageSlug && (
              <Link
                href={`/${claim.pageType === "CLUB" ? "clubs" : "etablissements"}/${claim.pageSlug}`}
                target="_blank"
                className="inline-flex items-center gap-1 font-bold text-slate-600 dark:text-slate-300 hover:underline"
              >
                Voir la page
                <ExternalLink size={11} />
              </Link>
            )}
            {claim.rejectionReason && (
              <span className="text-rose-600 dark:text-rose-400">Motif : {claim.rejectionReason}</span>
            )}
          </div>

          {rejecting?.id === claim.id && (
            <div className="space-y-2 border-t border-slate-100 dark:border-slate-800 pt-3">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Motif du refus (communiqué au demandeur)
              </label>
              <textarea
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                rows={2}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white"
                placeholder="Ex : justificatif illisible, demande hors périmètre…"
              />
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  className="gap-1.5"
                  loading={busy === claim.id}
                  onClick={() => decide(claim, "REJECTED", reason.trim())}
                >
                  Confirmer le refus
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setRejecting(null)}>
                  Annuler
                </Button>
              </div>
            </div>
          )}
        </article>
      ))}
    </div>
  );
}
