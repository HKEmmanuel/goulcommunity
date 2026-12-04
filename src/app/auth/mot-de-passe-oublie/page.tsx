"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail, ArrowLeft, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/**
 * Demande de réinitialisation.
 *
 * La réponse est volontairement neutre : elle ne dit jamais si l'adresse
 * correspond à un compte, pour ne pas transformer ce formulaire en outil de
 * découverte des inscrits.
 */
export default function MotDePasseOubliePage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [mailEnabled, setMailEnabled] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Envoi impossible pour le moment.");
      }

      setMailEnabled(data.mail_enabled !== false);
      setSent(true);
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : "Envoi impossible.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (sent) {
    return (
      <div className="w-full max-w-lg py-4 space-y-5 text-center">
        <CheckCircle2 size={44} className="mx-auto text-emerald-600" />
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          Demande enregistrée
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          {mailEnabled ? (
            <>
              Si un compte existe pour <strong>{email}</strong>, un lien de réinitialisation
              vient d&apos;être envoyé. Il expire dans 60 minutes.
            </>
          ) : (
            <>
              Votre demande pour <strong>{email}</strong> est enregistrée, mais l&apos;envoi
              d&apos;e-mails n&apos;est pas encore activé sur la plateforme.
            </>
          )}
        </p>
        {!mailEnabled && (
          <p className="text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-3">
            L&apos;envoi d&apos;e-mails n&apos;est pas encore activé sur cette installation :
            contactez un administrateur pour obtenir votre lien.
          </p>
        )}
        <Link href="/auth/connexion" className="inline-block text-sm font-semibold text-blue-700 hover:underline">
          Retour à la connexion
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full max-w-lg py-4 space-y-5">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          Mot de passe oublié
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Indiquez l&apos;adresse de votre compte : nous vous envoyons un lien pour en choisir un nouveau.
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        <Input
          label="Adresse email"
          type="email"
          placeholder="etudiant@universite.tg"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />

        {error && (
          <p className="text-xs font-semibold text-rose-600 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 rounded-xl p-3">
            {error}
          </p>
        )}

        <Button type="submit" variant="primary" size="lg" className="w-full" loading={isSubmitting}>
          <Mail size={16} />
          Envoyer le lien
        </Button>
      </form>

      <Link
        href="/auth/connexion"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white"
      >
        <ArrowLeft size={13} />
        Retour à la connexion
      </Link>
    </div>
  );
}
