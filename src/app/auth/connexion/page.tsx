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
      </div>
    </div>
  );
}
