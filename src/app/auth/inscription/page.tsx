"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, UserPlus, CheckCircle2, GraduationCap, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

const registerSchema = z
  .object({
    firstName: z.string().min(2, "Le prénom doit comporter au moins 2 caractères"),
    lastName: z.string().min(2, "Le nom doit comporter au moins 2 caractères"),
    username: z
      .string()
      .min(3, "Le nom d'utilisateur doit comporter au moins 3 caractères")
      .regex(/^[a-z0-9_]+$/, "Uniquement des lettres minuscules, chiffres et underscores"),
    email: z.string().email("Adresse email invalide"),
    password: z
      .string()
      .min(8, "Le mot de passe doit comporter au moins 8 caractères")
      .regex(/[A-Z]/, "Au moins une majuscule requise")
      .regex(/[0-9]/, "Au moins un chiffre requis"),
    confirmPassword: z.string(),

    // Champs facultatifs
    school: z.string().optional(),
    studyDomain: z.string().optional(),
    specialty: z.string().optional(),
    degreeLevel: z.string().optional(),
    skills: z.string().optional(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Les mots de passe ne correspondent pas",
    path: ["confirmPassword"],
  });

type RegisterForm = z.infer<typeof registerSchema>;

const STUDY_DOMAINS = [
  "Informatique, IA, Réseaux & Télécoms",
  "Sciences Économiques, Gestion & Finance",
  "Droit, Sciences Politiques & Relations Internationales",
  "Sciences de la Santé & Médecine",
  "Génie Civil, Électronique & Sciences de l'Ingénieur",
  "Lettres, Communication, Journalisme & Arts",
  "Sciences Agronomiques & Développement Durable",
  "Management, Marketing & Entrepreneuriat",
];

const DEGREE_LEVELS = [
  "Licence 1 (L1)",
  "Licence 2 (L2)",
  "Licence 3 (L3) / Bachelor",
  "Master 1 (M1)",
  "Master 2 (M2) / MBA",
  "Diplôme d'Ingénieur",
  "Doctorat / PhD",
  "BTS / DUT",
];

export default function InscriptionPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [showAcademicFields, setShowAcademicFields] = useState(true);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
  });

  const firstName = watch("firstName");
  const lastName = watch("lastName");
  const usernameValue = watch("username");

  // Le nom d'utilisateur est proposé tant que l'utilisateur ne l'a pas modifié.
  const [usernameEdited, setUsernameEdited] = useState(false);
  const [usernameState, setUsernameState] = useState<{
    status: "idle" | "checking" | "available" | "taken" | "unknown";
    suggestion?: string;
  }>({ status: "idle" });

  /** « Amadou Kone » → « amadou_kone » (minuscules, sans accents). */
  const slugifyUsername = (value: string) =>
    value
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "");

  useEffect(() => {
    if (usernameEdited) return;

    const base = slugifyUsername(`${firstName ?? ""} ${lastName ?? ""}`);

    if (base.length < 3) return;

    setValue("username", base, { shouldValidate: false });
  }, [firstName, lastName, usernameEdited, setValue]);

  // Disponibilité vérifiée à la frappe (400 ms), y compris pour la proposition.
  useEffect(() => {
    const value = (usernameValue ?? "").trim();

    if (value.length < 3) {
      setUsernameState({ status: "idle" });
      return;
    }

    setUsernameState({ status: "checking" });

    const timer = setTimeout(async () => {
      try {
        const response = await fetch(
          `/api/auth/username-suggestion?username=${encodeURIComponent(value)}`,
        );

        if (!response.ok) {
          // Ne jamais annoncer « déjà pris » quand la vérification a échoué :
          // on laisse l'utilisateur continuer, le serveur tranchera à l'envoi.
          setUsernameState({ status: "unknown" });
          return;
        }

        const data = await response.json();

        setUsernameState({
          status: data.available ? "available" : "taken",
          suggestion: data.suggestion,
        });
      } catch {
        setUsernameState({ status: "unknown" });
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [usernameValue]);

  const onSubmit = async (data: RegisterForm) => {
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: data.firstName,
          lastName: data.lastName,
          username: data.username,
          email: data.email,
          password: data.password,
          school: data.school || null,
          studyDomain: data.studyDomain || null,
          specialty: data.specialty || null,
          degreeLevel: data.degreeLevel || null,
          skills: data.skills || null,
        }),
      });

      const result = await res.json().catch(() => ({}));

      if (!res.ok) {
        // Laravel returns { message, errors } on validation failures.
        const firstError =
          result?.errors && typeof result.errors === "object"
            ? (Object.values(result.errors)[0] as string[] | undefined)?.[0]
            : undefined;
        toast.error(firstError || result.message || result.error || "Erreur lors de l'inscription");
        return;
      }

      const signInResult = await signIn("credentials", {
        email: data.email,
        password: data.password,
        redirect: false,
      });

      // Never claim success if the automatic login did not actually happen.
      if (signInResult?.error) {
        toast.success("Compte créé. Connectez-vous pour continuer.");
        router.push("/auth/connexion");
        return;
      }

      toast.success("Compte créé avec succès ! Bienvenue sur GOULCOMMUNITY !");
      router.push("/dashboard");
      router.refresh();
    } catch {
      toast.error("Une erreur inattendue est survenue. Veuillez réessayer.");
    }
  };

  return (
    <div className="w-full max-w-lg py-4">
      <div className="text-center mb-6 space-y-1.5">
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Créer un compte étudiant
        </h1>
        <p className="text-xs text-slate-500">
          Déjà inscrit ?{" "}
          <Link href="/auth/connexion" className="text-blue-600 font-semibold hover:underline">
            Se connecter
          </Link>
        </p>
      </div>

      <div className="clean-card p-6 sm:p-8 bg-white border border-slate-200 shadow-sm">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Prénom"
              placeholder="Ex: Kodjo"
              error={errors.firstName?.message}
              {...register("firstName")}
            />
            <Input
              label="Nom"
              placeholder="Ex: Mensah"
              error={errors.lastName?.message}
              {...register("lastName")}
            />
          </div>

          <div>
            <Input
              label="Nom d'utilisateur unique"
              placeholder="kodjo_m"
              hint={
                usernameEdited
                  ? "Lettres minuscules, chiffres et « _ » uniquement"
                  : "Proposé à partir de votre nom — vous pouvez le modifier"
              }
              error={errors.username?.message}
              {...register("username", {
                onChange: () => setUsernameEdited(true),
              })}
            />

            {usernameState.status === "checking" && (
              <p className="mt-1 text-[11px] text-slate-400">Vérification de la disponibilité…</p>
            )}

            {usernameState.status === "available" && (
              <p className="mt-1 text-[11px] font-semibold text-emerald-600">✓ Disponible</p>
            )}

            {usernameState.status === "unknown" && (
              <p className="mt-1 text-[11px] text-slate-400">
                Vérification momentanément indisponible — l&apos;unicité sera contrôlée à
                l&apos;envoi.
              </p>
            )}

            {usernameState.status === "taken" && (
              <p className="mt-1 text-[11px] text-rose-600">
                ✗ Déjà pris ·{" "}
                {usernameState.suggestion && usernameState.suggestion !== usernameValue ? (
                  <button
                    type="button"
                    onClick={() => {
                      setValue("username", usernameState.suggestion as string, {
                        shouldValidate: true,
                      });
                      setUsernameEdited(true);
                    }}
                    className="font-bold underline hover:text-rose-700 cursor-pointer"
                  >
                    utiliser « {usernameState.suggestion} »
                  </button>
                ) : (
                  <span>choisissez un autre nom</span>
                )}
              </p>
            )}
          </div>

          <Input
            label="Adresse email"
            type="email"
            placeholder="kodjo@etudiant.tg"
            error={errors.email?.message}
            {...register("email")}
          />

          <Input
            label="Mot de passe"
            type={showPassword ? "text" : "password"}
            placeholder="••••••••"
            hint="8 caractères min., au moins 1 majuscule et 1 chiffre"
            error={errors.password?.message}
            rightIcon={
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            }
            {...register("password")}
          />

          <Input
            label="Confirmer le mot de passe"
            type={showPassword ? "text" : "password"}
            placeholder="••••••••"
            error={errors.confirmPassword?.message}
            {...register("confirmPassword")}
          />

          {/* Section Accordéon Facultative : École & Parcours */}
          <div className="pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowAcademicFields(!showAcademicFields)}
              className="w-full py-2.5 px-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 flex items-center justify-between text-xs font-bold text-slate-700 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2 text-slate-800">
                <GraduationCap size={15} className="text-blue-600" />
                Mon école &amp; ma filière — recommandé, facultatif
              </span>
              {showAcademicFields ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>

            {showAcademicFields && (
              <div className="mt-3 p-4 bg-slate-50/70 rounded-2xl border border-slate-200/70 space-y-3.5 animate-in fade-in-50 duration-150">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    École ou Université
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Université de Lomé, ESGIS, Université de Kara..."
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                    {...register("school")}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Domaine d&apos;études
                    </label>
                    <input
                      type="text"
                      list="registerDomainsList"
                      placeholder="Ex: Informatique, Droit..."
                      className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                      {...register("studyDomain")}
                    />
                    <datalist id="registerDomainsList">
                      {STUDY_DOMAINS.map((d) => (
                        <option key={d} value={d} />
                      ))}
                    </datalist>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Spécialité / Filière
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: Génie Logiciel, Finance..."
                      className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                      {...register("specialty")}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Niveau / Mention
                    </label>
                    <input
                      type="text"
                      list="registerLevelsList"
                      placeholder="Ex: Licence 2, Master 1..."
                      className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                      {...register("degreeLevel")}
                    />
                    <datalist id="registerLevelsList">
                      {DEGREE_LEVELS.map((lvl) => (
                        <option key={lvl} value={lvl} />
                      ))}
                    </datalist>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Compétences clés
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: React, Python, Gestion de projet..."
                      className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                      {...register("skills")}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="pt-2">
            <Button
              type="submit"
              size="lg"
              className="w-full font-semibold gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-xs cursor-pointer"
              loading={isSubmitting}
            >
              <UserPlus size={16} />
              Créer mon compte
            </Button>
          </div>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-center gap-2 text-[11px] text-slate-400">
          <CheckCircle2 size={13} className="text-emerald-500" />
          <span>Inscription 100% gratuite et sécurisée pour les étudiants du Togo</span>
        </div>
      </div>
    </div>
  );
}
