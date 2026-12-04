"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { KeyRound, CheckCircle2, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/**
 * Choix du nouveau mot de passe, à partir du lien reçu par e-mail.
 *
 * Le jeton et l'adresse arrivent dans l'URL : ils sont validés côté serveur,
 * jamais côté navigateur.
 */
export default function ReinitialiserPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const email = searchParams.get("email") ?? "";

  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (password !== confirmation) {
      setError("Les deux mots de passe ne correspondent pas.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          email,
          password,
          password_confirmation: confirmation,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Ce lien est invalide ou a expiré.");
      }

      setDone(true);
      window.setTimeout(() => router.push("/auth/connexion"), 2500);
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : "Réinitialisation impossible.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!token || !email) {
    return (
      <div className="w-full max-w-lg py-4 space-y-4 text-center">
        <AlertTriangle size={40} className="mx-auto text-amber-500" />
        <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">Lien incomplet</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Ce lien ne contient pas les informations nécessaires. Demandez-en un nouveau.
        </p>
        <Link href="/auth/mot-de-passe-oublie" className="text-sm font-semibold text-blue-700 hover:underline">
          Demander un nouveau lien
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="w-full max-w-lg py-4 space-y-4 text-center">
        <CheckCircle2 size={44} className="mx-auto text-emerald-600" />
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          Mot de passe modifié
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Vous pouvez maintenant vous connecter avec votre nouveau mot de passe.
        </p>
        <Link href="/auth/connexion" className="text-sm font-semibold text-blue-700 hover:underline">
          Aller à la connexion
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full max-w-lg py-4 space-y-5">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          Nouveau mot de passe
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Compte : <strong>{email}</strong>
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        <Input
          label="Nouveau mot de passe"
          type="password"
          placeholder="8 caractères, une majuscule, un chiffre"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
        <Input
          label="Confirmer le mot de passe"
          type="password"
          placeholder="Répétez le mot de passe"
          value={confirmation}
          onChange={(event) => setConfirmation(event.target.value)}
          required
        />

        {error && (
          <p className="text-xs font-semibold text-rose-600 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 rounded-xl p-3">
            {error}
          </p>
        )}

        <Button type="submit" variant="primary" size="lg" className="w-full" loading={isSubmitting}>
          <KeyRound size={16} />
          Enregistrer le mot de passe
        </Button>
      </form>
    </div>
  );
}
