"use client";

import { useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Eye,
  EyeOff,
  LogIn,
  User,
  Shield,
  Building2,
  GraduationCap,
  Wallet,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

const loginSchema = z.object({
  email: z.string().email("Adresse email invalide"),
  password: z.string().min(6, "Le mot de passe doit comporter au moins 6 caractères"),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function ConnexionPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/dashboard";
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginForm) => {
    const result = await signIn("credentials", {
      email: data.email,
      password: data.password,
      redirect: false,
    });

    if (result?.error) {
      toast.error("Email ou mot de passe incorrect");
    } else {
      toast.success("Connexion réussie !");
      router.push(callbackUrl);
      router.refresh();
    }
  };

  const fillQuickDemo = (email: string, pass: string, roleName: string) => {
    setValue("email", email, { shouldValidate: true });
    setValue("password", pass, { shouldValidate: true });
    toast.info(`Profil ${roleName} pré-rempli (${email})`);
  };

  return (
    <div className="w-full max-w-lg py-4">
      <div className="text-center mb-6 space-y-1.5">
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Connexion à votre compte
        </h1>
        <p className="text-xs text-slate-500">
          Pas encore inscrit ?{" "}
          <Link href="/auth/inscription" className="text-blue-600 font-semibold hover:underline">
            Créer un compte étudiant
          </Link>
        </p>
      </div>

      <div className="clean-card p-6 sm:p-8 bg-white border border-slate-200 shadow-sm">
        {/* Formulaire de connexion officiel */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            label="Adresse email"
            type="email"
            placeholder="etudiant@universite.tg"
            error={errors.email?.message}
            {...register("email")}
          />

          <Input
            label="Mot de passe"
            type={showPassword ? "text" : "password"}
            placeholder="••••••••"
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

          <div className="flex justify-end pt-0.5">
            {/* There is no self-service reset endpoint yet: pointing to a
                non-existent page would be worse than stating the procedure. */}
            <span className="text-xs font-medium text-slate-400">
              Mot de passe oublié ? Contactez un administrateur.
            </span>
          </div>

          <Button
            type="submit"
            size="lg"
            className="w-full font-semibold gap-2 mt-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-xs cursor-pointer"
            loading={isSubmitting}
          >
            <LogIn size={16} />
            Se connecter
          </Button>
        </form>

        {/* ─── COMPTES DE TEST RAPIDES PAR RÔLE HIÉRARCHIQUE (1 CLIC) ──────── */}
        <div className="mt-8 pt-5 border-t border-slate-100 space-y-3">
          <div className="text-center space-y-0.5">
            <p className="text-xs font-bold text-slate-800 flex items-center justify-center gap-1.5">
              <Sparkles size={13} className="text-[#B45F2C]" />
              <span>Tester un profil hiérarchique en 1 clic</span>
            </p>
            <p className="text-[11px] text-slate-400">
              Cliquez sur un rôle pour pré-remplir ses identifiants et tester son tableau de bord dédié.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
            {/* 1. Super Admin */}
            <button
              type="button"
              onClick={() => fillQuickDemo("admin@goulcommunity.tg", "Admin2024!", "Super Admin")}
              className="p-2.5 rounded-xl border border-amber-200 bg-amber-50/50 hover:bg-amber-100/60 hover:border-amber-300 text-left transition-all cursor-pointer shadow-2xs"
            >
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                <ShieldAlert size={13} className="text-amber-600 shrink-0" />
                <span className="truncate">Super Admin</span>
              </div>
              <p className="text-[10px] text-amber-700 mt-0.5 truncate font-medium">Edem (Back-office)</p>
            </button>

            {/* 2. Recteur Établissement */}
            <button
              type="button"
              onClick={() => fillQuickDemo("recteur@univ-lome.tg", "Univ2024!", "Direction Université")}
              className="p-2.5 rounded-xl border border-blue-200 bg-blue-50/50 hover:bg-blue-100/60 hover:border-blue-300 text-left transition-all cursor-pointer shadow-2xs"
            >
              <div className="flex items-center gap-1.5 text-xs font-bold text-blue-900">
                <Building2 size={13} className="text-blue-600 shrink-0" />
                <span className="truncate">Recteur Univ.</span>
              </div>
              <p className="text-[10px] text-blue-700 mt-0.5 truncate font-medium">Prof. Kokoroko (UL)</p>
            </button>

            {/* 3. Présidente Club Officiel */}
            <button
              type="button"
              onClick={() => fillQuickDemo("president.techclub@esgis.org", "Club2024!", "Présidente Club")}
              className="p-2.5 rounded-xl border border-purple-200 bg-purple-50/50 hover:bg-purple-100/60 hover:border-purple-300 text-left transition-all cursor-pointer shadow-2xs"
            >
              <div className="flex items-center gap-1.5 text-xs font-bold text-purple-900">
                <GraduationCap size={13} className="text-purple-600 shrink-0" />
                <span className="truncate">Présidente Club</span>
              </div>
              <p className="text-[10px] text-purple-700 mt-0.5 truncate font-medium">Farida (TechClub)</p>
            </button>

            {/* 4. Trésorier de Club */}
            <button
              type="button"
              onClick={() => fillQuickDemo("tresorier.robotique@univ-lome.tg", "Tresor2024!", "Trésorier Club")}
              className="p-2.5 rounded-xl border border-emerald-200 bg-emerald-50/50 hover:bg-emerald-100/60 hover:border-emerald-300 text-left transition-all cursor-pointer shadow-2xs"
            >
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                <Wallet size={13} className="text-emerald-600 shrink-0" />
                <span className="truncate">Trésorier Club</span>
              </div>
              <p className="text-[10px] text-emerald-700 mt-0.5 truncate font-medium">Kodjo (Robotique)</p>
            </button>

            {/* 5. Modérateur Plateforme */}
            <button
              type="button"
              onClick={() => fillQuickDemo("moderateur@goulcommunity.tg", "Modo2024!", "Modératrice")}
              className="p-2.5 rounded-xl border border-indigo-200 bg-indigo-50/50 hover:bg-indigo-100/60 hover:border-indigo-300 text-left transition-all cursor-pointer shadow-2xs"
            >
              <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-900">
                <Shield size={13} className="text-indigo-600 shrink-0" />
                <span className="truncate">Modératrice</span>
              </div>
              <p className="text-[10px] text-indigo-700 mt-0.5 truncate font-medium">Amina (Contenus)</p>
            </button>

            {/* 6. Étudiant Standard */}
            <button
              type="button"
              onClick={() => fillQuickDemo("amadou@demo.tg", "Student2024!", "Étudiant")}
              className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-slate-300 text-left transition-all cursor-pointer shadow-2xs"
            >
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                <User size={13} className="text-slate-600 shrink-0" />
                <span className="truncate">Étudiant</span>
              </div>
              <p className="text-[10px] text-slate-500 mt-0.5 truncate font-medium">Amadou (Membre)</p>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
