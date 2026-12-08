"use client";

import { useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { ShieldCheck, X, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

type PageKind = "CLUB" | "INSTITUTION";

interface ClaimPageButtonProps {
  pageType: PageKind;
  pageId: string;
  pageName: string;
  /** Libellé du bouton, adapté au contexte. */
  label?: string;
}

const ROLE_OPTIONS: Record<PageKind, { value: string; label: string }[]> = {
  CLUB: [
    { value: "CLUB_PRESIDENT", label: "Président(e)" },
    { value: "CLUB_VICE_PRESIDENT", label: "Vice-président(e)" },
    { value: "CLUB_SECRETARY", label: "Secrétaire général(e)" },
    { value: "CLUB_TREASURER", label: "Trésorier(ère)" },
    { value: "CLUB_COMMUNICATION", label: "Chargé(e) de communication" },
    { value: "CLUB_MODERATOR", label: "Modérateur(trice)" },
  ],
  INSTITUTION: [
    { value: "INSTITUTION_OWNER", label: "Responsable de l'établissement" },
    { value: "INSTITUTION_MANAGER", label: "Gestionnaire" },
    { value: "INSTITUTION_STUDENT_AFFAIRS", label: "Vie étudiante" },
    { value: "INSTITUTION_COMMUNICATION", label: "Communication" },
  ],
};

/**
 * « Je représente cette page ».
 *
 * Le rôle n'est jamais choisi à l'inscription : la demande est vérifiée par un
 * administrateur avant d'accorder le moindre droit.
 */
export default function ClaimPageButton({
  pageType,
  pageId,
  pageName,
  label = "Je représente cette page",
}: ClaimPageButtonProps) {
  const { status } = useSession();
  const [open, setOpen] = useState(false);
  const [requestedRole, setRequestedRole] = useState(ROLE_OPTIONS[pageType][0].value);
  const [jobTitle, setJobTitle] = useState("");
  const [motivation, setMotivation] = useState("");
  const [proofUrl, setProofUrl] = useState("");
  const [sending, setSending] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSending(true);

    try {
      const response = await fetch("/api/claims", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pageType,
          pageId,
          requestedRole,
          jobTitle: jobTitle.trim() || null,
          motivation: motivation.trim() || null,
          proofUrl: proofUrl.trim() || null,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Demande impossible.");
      }

      toast.success("Demande envoyée. Un administrateur la vérifiera sous 7 jours.");
      setOpen(false);
      setMotivation("");
      setProofUrl("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Demande impossible.");
    } finally {
      setSending(false);
    }
  };

  if (status !== "authenticated") {
    return (
      <Link
        href="/auth/connexion"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 dark:text-blue-300 hover:underline"
      >
        <ShieldCheck size={13} />
        {label}
      </Link>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 dark:text-blue-300 hover:underline cursor-pointer"
      >
        <ShieldCheck size={13} />
        {label}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={() => !sending && setOpen(false)}
          />

          <form
            onSubmit={submit}
            className="relative w-full sm:max-w-lg bg-white dark:bg-[#0f172a] rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 p-5 sm:p-6 space-y-4 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-black text-slate-900 dark:text-white">
                  Revendiquer cette page
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{pageName}</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Fermer"
              >
                <X size={16} />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Votre rôle dans cette page
              </label>
              <select
                value={requestedRole}
                onChange={(event) => setRequestedRole(event.target.value)}
                className="w-full h-11 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-white"
              >
                {ROLE_OPTIONS[pageType].map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Fonction exacte
              </label>
              <input
                value={jobTitle}
                onChange={(event) => setJobTitle(event.target.value)}
                placeholder="Ex : Présidente du club, Directeur des études…"
                className="w-full h-11 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Pourquoi cette demande ?
              </label>
              <textarea
                value={motivation}
                onChange={(event) => setMotivation(event.target.value)}
                rows={3}
                placeholder="Quelques phrases suffisent : depuis quand, comment vous joindre, ce que vous souhaitez gérer."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-white resize-y"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Justificatif (facultatif)
              </label>
              <input
                value={proofUrl}
                onChange={(event) => setProofUrl(event.target.value)}
                placeholder="Lien vers une attestation, un arrêté, une page officielle…"
                className="w-full h-11 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Votre demande est examinée par un administrateur. Vous recevrez le rôle
              seulement après vérification — 7 jours ouvrés maximum.
            </p>

            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              <Button type="submit" variant="primary" className="flex-1" loading={sending}>
                <Send size={14} />
                Envoyer la demande
              </Button>
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => setOpen(false)}
                disabled={sending}
              >
                Annuler
              </Button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
