"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Users, Plus, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { toast } from "sonner";
import Link from "next/link";
import SearchableCountrySelect from "@/components/shared/SearchableCountrySelect";
import { getCitiesForCountry } from "@/lib/geo";

const createClubSchema = z.object({
  name: z.string().min(2, "Le nom doit contenir au moins 2 caractères"),
  description: z.string().min(10, "La description doit contenir au moins 10 caractères"),
  motto: z.string().optional(),
  foundedYear: z.string().optional(),
  meetingPlace: z.string().optional(),
  institutionSlug: z.string().optional(),
  longDescription: z.string().optional(),
});

type CreateClubForm = z.infer<typeof createClubSchema>;

export default function CreerClubPage() {
  const router = useRouter();
  const [institutionId, setInstitutionId] = useState<string | null>(null);
  const [lookingUp, setLookingUp] = useState(false);
  const [country, setCountry] = useState<string | null>(null);
  const [city, setCity] = useState("");
  const [customCity, setCustomCity] = useState("");

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreateClubForm>({
    resolver: zodResolver(createClubSchema),
  });

  const institutionSlug = watch("institutionSlug");

  const lookupInstitution = async () => {
    if (!institutionSlug?.trim()) return;
    setLookingUp(true);
    try {
      const res = await fetch(
        `/api/institutions/${encodeURIComponent(institutionSlug.trim())}`
      );
      if (res.ok) {
        const data = await res.json();
        const id = data.institution?.id || data.id;
        if (id) {
          setInstitutionId(id);
          toast.success(`Établissement trouvé : ${data.institution?.name || data.name}`);
        } else {
          toast.error("Établissement introuvable pour ce slug.");
          setInstitutionId(null);
        }
      } else {
        toast.error("Établissement introuvable pour ce slug.");
        setInstitutionId(null);
      }
    } catch {
      toast.error("Erreur lors de la recherche.");
    } finally {
      setLookingUp(false);
    }
  };

  const onSubmit = async (data: CreateClubForm) => {
    try {
      const payload: Record<string, unknown> = {
        name: data.name,
        description: data.description,
        motto: data.motto?.trim() || null,
        foundedYear: data.foundedYear?.trim() || null,
        meetingPlace: data.meetingPlace?.trim() || null,
      };
      if (data.longDescription?.trim()) {
        payload.longDescription = data.longDescription;
      }
      if (institutionId) {
        payload.institutionId = institutionId;
      }
      const effectiveCity = city === "__CUSTOM__" ? customCity.trim() : city.trim();
      if (country) {
        payload.country = country;
      }
      if (effectiveCity) {
        payload.city = effectiveCity;
      }

      const res = await fetch("/api/clubs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Erreur lors de la création");

      toast.success("Club créé avec succès !");
      router.push("/dashboard/mes-clubs");
    } catch (err: unknown) {
      const error = err as Error;
      toast.error(error.message || "Erreur lors de la création du club");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3 pb-4 border-b border-[#E2E8F0]">
        <Link
          href="/dashboard/mes-clubs"
          className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:text-slate-100 flex items-center gap-1 transition-colors"
        >
          Mes clubs
        </Link>
        <ArrowRight size={12} className="text-slate-500 dark:text-slate-400" />
        <span className="text-xs text-slate-900 dark:text-slate-100 font-semibold">Créer un club</span>
      </div>

      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Users size={24} className="text-[#202A8D]" />
          Créer un nouveau club
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Remplissez les informations ci-dessous pour créer votre club. Vous en
          deviendrez automatiquement le gestionnaire.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Informations du club</CardTitle>
          <CardDescription>
            Ces informations seront affichées sur la page publique de votre club.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* Name */}
            <div>
              <Input
                label="Nom du club *"
                placeholder="Ex: Club Informatique de l'UL"
                error={errors.name?.message}
                {...register("name")}
              />
            </div>

            {/* Slogan & Année */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Devise ou Slogan (Optionnel)"
                placeholder="Ex: Innover, Partager, Exceller"
                {...register("motto")}
              />
              <Input
                label="Année de fondation (Optionnel)"
                placeholder="Ex: 2024"
                {...register("foundedYear")}
              />
            </div>

            {/* Description */}
            <div>
              <Textarea
                label="Description courte *"
                placeholder="Décrivez brièvement votre club en quelques mots..."
                error={errors.description?.message}
                {...register("description")}
              />
            </div>

            {/* Localisation optionnelle : Pays & Ville */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <label className="block text-xs font-semibold text-slate-900 dark:text-slate-100 mb-1">
                  Pays d&apos;implantation <span className="text-slate-500 dark:text-slate-400 font-normal">(optionnel)</span>
                </label>
                <SearchableCountrySelect
                  value={country}
                  onChange={(c) => {
                    setCountry(c);
                    setCity("");
                    setCustomCity("");
                  }}
                  allowAll={true}
                  allLabel="Non spécifié (Optionnel)"
                  placeholder="Sélectionner ou chercher le pays..."
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-900 dark:text-slate-100 mb-1">
                  Ville d&apos;implantation <span className="text-slate-500 dark:text-slate-400 font-normal">(optionnel)</span>
                </label>
                {country && getCitiesForCountry(country).length > 0 ? (
                  <div className="space-y-1.5">
                    <select
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full text-xs font-medium px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-2xs cursor-pointer"
                    >
                      <option value="">Sélectionner une ville...</option>
                      {getCitiesForCountry(country).map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                      <option value="__CUSTOM__">+ Autre ville...</option>
                    </select>
                    {city === "__CUSTOM__" && (
                      <Input
                        placeholder="Saisissez le nom de la ville..."
                        value={customCity}
                        onChange={(e) => setCustomCity(e.target.value)}
                      />
                    )}
                  </div>
                ) : (
                  <Input
                    placeholder="Ex: Lomé, Cotonou, Abidjan..."
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                )}
              </div>
            </div>

            {/* Institution lookup */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-900 dark:text-slate-100">
                Établissement de rattachement{" "}
                <span className="text-slate-500 dark:text-slate-400 font-normal">(optionnel)</span>
              </label>
              <div className="flex gap-2">
                <div className="flex-1">
                  <Input
                    placeholder="Slug de l'établissement (ex: universite-de-lome)"
                    {...register("institutionSlug")}
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={lookupInstitution}
                  loading={lookingUp}
                  className="shrink-0"
                >
                  Vérifier
                </Button>
              </div>
              {institutionId && (
                <p className="text-xs text-green-600 font-semibold flex items-center gap-1">
                  ✓ Établissement lié avec succès (ID: {institutionId.slice(0, 8)}…)
                </p>
              )}
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Entrez le slug de l&apos;université ou de l&apos;école à laquelle appartient ce club, puis cliquez sur{" "}
                <strong>Vérifier</strong>.
              </p>
            </div>

            {/* Long description */}
            <div>
              <Textarea
                label="Description longue"
                placeholder="Décrivez votre club en détail : historique, objectifs, activités proposées..."
                {...register("longDescription")}
              />
            </div>

            {/* Actions */}
            <div className="flex items-center gap-3 pt-2">
              <Button
                type="submit"
                variant="primary"
                loading={isSubmitting}
                className="gap-2"
              >
                <Plus size={16} />
                Créer le club
              </Button>
              <Link href="/dashboard/mes-clubs">
                <Button type="button" variant="outline">
                  Annuler
                </Button>
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
