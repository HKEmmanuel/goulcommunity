"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";
import { Trash2, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

/**
 * Suppression définitive du compte.
 *
 * Google Play l'exige pour toute application qui permet de créer un compte.
 * Le mot de passe est redemandé : un jeton volé ne doit pas suffire à effacer
 * un compte.
 */
export default function DeleteAccountButton() {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirm = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setBusy(true);

    try {
      const response = await fetch("/api/auth/me", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Suppression impossible.");
      }

      toast.success("Votre compte a été supprimé.");
      await signOut({ callbackUrl: "/" });
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : "Suppression impossible.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-600 hover:underline cursor-pointer"
      >
        <Trash2 size={13} />
        Supprimer mon compte
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={() => !busy && setOpen(false)}
          />

          <form
            onSubmit={confirm}
            className="relative w-full sm:max-w-md bg-white dark:bg-[#0f172a] rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle size={20} className="text-rose-600 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-lg font-black text-slate-900 dark:text-white">
                  Supprimer définitivement votre compte ?
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                  Profil, abonnements, publications, rôles de page et demandes de gestion
                  seront effacés. Cette action est <strong>irréversible</strong>.
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Confirmez avec votre mot de passe
              </label>
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                autoComplete="current-password"
                className="w-full h-11 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-white"
              />
            </div>

            {error && (
              <p className="text-xs font-semibold text-rose-600 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 rounded-lg p-2.5">
                {error}
              </p>
            )}

            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="submit"
                disabled={busy}
                className="flex-1 h-11 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-sm font-bold transition-colors cursor-pointer"
              >
                {busy ? "Suppression…" : "Supprimer définitivement"}
              </button>
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => setOpen(false)}
                disabled={busy}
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
