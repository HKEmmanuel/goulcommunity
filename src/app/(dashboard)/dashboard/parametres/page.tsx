"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Settings,
  User,
  Lock,
  GraduationCap,
  Briefcase,
  Save,
  Globe,
  MapPin,
  Sparkles,
  Award,
  Link as LinkIcon,
  Code2,
  Plus,
  Trash2,
  Building2,
  Calendar,
  X,
  Check,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import SearchableCountrySelect from "@/components/shared/SearchableCountrySelect";
import { toast } from "sonner";
import DeleteAccountButton from "@/components/account/DeleteAccountButton";

const profileSchema = z.object({
  firstName: z.string().min(2, "2 caractères minimum"),
  lastName: z.string().min(2, "2 caractères minimum"),
  bio: z.string().max(500, "500 caractères maximum").optional().nullable(),
  city: z.string().optional().nullable(),
  country: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),

  // Parcours Académique (Facultatif)
  school: z.string().optional().nullable(),
  studyDomain: z.string().optional().nullable(),
  specialty: z.string().optional().nullable(),
  degreeLevel: z.string().optional().nullable(),
  academicYear: z.string().optional().nullable(),

  // Compétences & Expériences (Facultatif)
  skills: z.string().optional().nullable(),
  experiences: z.string().optional().nullable(),
  linkedinUrl: z.string().optional().nullable(),
  githubUrl: z.string().optional().nullable(),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(6, "Mot de passe requis"),
  newPassword: z.string().min(8, "Au moins 8 caractères"),
  confirmPassword: z.string(),
}).refine((d) => d.newPassword === d.confirmPassword, {
  message: "Les mots de passe ne correspondent pas",
  path: ["confirmPassword"],
});

type ProfileFormData = z.infer<typeof profileSchema>;

const STUDY_DOMAINS = [
  "Informatique, IA, Réseaux & Télécoms",
  "Sciences Économiques, Gestion & Finance",
  "Droit, Sciences Politiques & Relations Internationales",
  "Sciences de la Santé & Médecine",
  "Génie Civil, Électronique & Sciences de l'Ingénieur",
  "Lettres, Communication, Journalisme & Arts",
  "Sciences Agronomiques & Développement Durable",
  "Management, Marketing & Entrepreneuriat",
  "Mathématiques, Physique & Chimie",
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
  "Ancien élève / Diplômé (Alumni)",
];

export interface EducationItem {
  id: string;
  school: string;
  degree: string;
  field: string;
  year: string;
  current?: boolean;
  description?: string;
}

export interface ExperienceItem {
  id: string;
  title: string;
  organization: string;
  period: string;
  current?: boolean;
  description?: string;
}

const POPULAR_SKILL_SUGGESTIONS = [
  "Gestion de projet",
  "Trésorerie & Budget",
  "Communication digitale",
  "Leadership d'équipe",
  "Prise de parole",
  "Python",
  "React / Next.js",
  "Design Figma",
  "Organisation d'événements",
  "Comptabilité associative",
  "Rédaction de rapports",
  "Négociation & Partenariats",
];

export default function ParametresPage() {
  const [activeTab, setActiveTab] = useState<"general" | "academic" | "skills" | "security">("general");
  const [user, setUser] = useState<any>(null);
  const [userCountry, setUserCountry] = useState<string>("TG");

  // Formations universitaires dynamiques
  const [educationsList, setEducationsList] = useState<EducationItem[]>([]);

  // Compétences dynamiques
  const [skillsList, setSkillsList] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState<string>("");

  // Expériences dynamiques
  const [experiencesList, setExperiencesList] = useState<ExperienceItem[]>([]);

  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    reset: resetProfile,
    setValue: setProfileValue,
    watch: watchProfile,
    formState: { isSubmitting: isProfileSubmitting },
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
  });

  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    reset: resetPassword,
    formState: { errors: passwordErrors, isSubmitting: isPasswordSubmitting },
  } = useForm({
    resolver: zodResolver(passwordSchema),
  });

  useEffect(() => {
    fetch("/api/users/me")
      .then((res) => res.json())
      .then((d) => {
        if (d.user) {
          setUser(d.user);
          setUserCountry(d.user.country || "TG");
          resetProfile({
            firstName: d.user.firstName || "",
            lastName: d.user.lastName || "",
            bio: d.user.bio || "",
            city: d.user.city || "",
            country: d.user.country || "TG",
            phone: d.user.phone || "",
            school: d.user.school || "",
            studyDomain: d.user.studyDomain || "",
            specialty: d.user.specialty || "",
            degreeLevel: d.user.degreeLevel || "",
            academicYear: d.user.academicYear || "",
            skills: d.user.skills || "",
            experiences: d.user.experiences || "",
            linkedinUrl: d.user.linkedinUrl || "",
            githubUrl: d.user.githubUrl || "",
          });

          // 1. Initialiser educations
          let eds: EducationItem[] = [];
          if (d.user.educations) {
            try {
              const parsed = JSON.parse(d.user.educations);
              if (Array.isArray(parsed)) eds = parsed;
            } catch {}
          }
          if (eds.length === 0 && d.user.school) {
            eds = [
              {
                id: "ed-1",
                school: d.user.school,
                degree: d.user.degreeLevel || "Licence 3 (L3) / Bachelor",
                field: d.user.specialty || d.user.studyDomain || "",
                year: d.user.academicYear || "2024-2025",
                current: true,
              },
            ];
          }
          setEducationsList(eds);

          // 2. Initialiser skills
          let sks: string[] = [];
          if (d.user.skills) {
            try {
              const parsed = JSON.parse(d.user.skills);
              if (Array.isArray(parsed)) sks = parsed;
            } catch {
              sks = d.user.skills
                .split(",")
                .map((s: string) => s.trim())
                .filter(Boolean);
            }
          }
          setSkillsList(sks);

          // 3. Initialiser experiences
          let exps: ExperienceItem[] = [];
          if (d.user.experiences) {
            try {
              const parsed = JSON.parse(d.user.experiences);
              if (Array.isArray(parsed)) exps = parsed;
            } catch {
              if (d.user.experiences.trim()) {
                exps = [
                  {
                    id: "exp-1",
                    title: "Expérience associative",
                    organization: "",
                    period: "2024",
                    description: d.user.experiences,
                    current: true,
                  },
                ];
              }
            }
          }
          setExperiencesList(exps);
        }
      });
  }, [resetProfile]);

  // Formations helpers
  const handleAddEducation = () => {
    const newEd: EducationItem = {
      id: Math.random().toString(),
      school: "",
      degree: "Licence 3 (L3) / Bachelor",
      field: "",
      year: "2024-2025",
      current: true,
      description: "",
    };
    setEducationsList((prev) => [...prev, newEd]);
  };

  const handleUpdateEducation = (id: string, field: keyof EducationItem, value: any) => {
    setEducationsList((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const handleRemoveEducation = (id: string) => {
    setEducationsList((prev) => prev.filter((item) => item.id !== id));
  };

  // Compétences helpers
  const handleAddSkill = (skillToAdd?: string) => {
    const val = (skillToAdd || skillInput).trim();
    if (!val) return;
    if (skillsList.some((s) => s.toLowerCase() === val.toLowerCase())) {
      toast.error("Cette compétence est déjà présente");
      return;
    }
    setSkillsList((prev) => [...prev, val]);
    setSkillInput("");
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    setSkillsList((prev) => prev.filter((s) => s !== skillToRemove));
  };

  // Expériences helpers
  const handleAddExperience = () => {
    const newExp: ExperienceItem = {
      id: Math.random().toString(),
      title: "",
      organization: "",
      period: "2024 - 2025",
      current: true,
      description: "",
    };
    setExperiencesList((prev) => [...prev, newExp]);
  };

  const handleUpdateExperience = (id: string, field: keyof ExperienceItem, value: any) => {
    setExperiencesList((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const handleRemoveExperience = (id: string) => {
    setExperiencesList((prev) => prev.filter((item) => item.id !== id));
  };

  const onUpdateProfile = async (data: ProfileFormData) => {
    try {
      const payload = {
        ...data,
        country: userCountry,
        educations: JSON.stringify(educationsList),
        school: educationsList[0]?.school || data.school || null,
        degreeLevel: educationsList[0]?.degree || data.degreeLevel || null,
        specialty: educationsList[0]?.field || data.specialty || null,
        academicYear: educationsList[0]?.year || data.academicYear || null,
        studyDomain: educationsList[0]?.field || data.studyDomain || null,
        skills: skillsList.join(", "),
        experiences: JSON.stringify(experiencesList),
      };

      const res = await fetch("/api/users/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error);

      setUser(result.user);
      toast.success("Profil, parcours et compétences mis à jour avec succès !");
    } catch (err: any) {
      toast.error(err.message || "Erreur lors de la sauvegarde");
    }
  };

  const onUpdatePassword = async (data: any) => {
    try {
      const res = await fetch("/api/users/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: data.currentPassword,
          newPassword: data.newPassword,
        }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error);
      toast.success("Mot de passe modifié avec succès !");
      resetPassword();
    } catch (err: any) {
      toast.error(err.message || "Erreur lors du changement de mot de passe");
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="pb-4 border-b border-slate-200">
        <h1 className="text-2xl font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Settings size={24} className="text-[#202A8D]" />
          Paramètres du profil &amp; Parcours
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Complétez vos informations d&apos;identité, votre école, vos filières, compétences et expériences pour enrichir votre visibilité sur la plateforme.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab("general")}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer shrink-0 ${
            activeTab === "general"
              ? "bg-[#202A8D] text-white shadow-xs"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          }`}
        >
          <User size={15} />
          <span>1. Identité &amp; Contact</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("academic")}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer shrink-0 ${
            activeTab === "academic"
              ? "bg-[#202A8D] text-white shadow-xs"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          }`}
        >
          <GraduationCap size={15} />
          <span>2. École &amp; Parcours Académique</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("skills")}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer shrink-0 ${
            activeTab === "skills"
              ? "bg-[#202A8D] text-white shadow-xs"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          }`}
        >
          <Briefcase size={15} />
          <span>3. Compétences &amp; Expériences</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("security")}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer shrink-0 ${
            activeTab === "security"
              ? "bg-[#202A8D] text-white shadow-xs"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          }`}
        >
          <Lock size={15} />
          <span>4. Sécurité &amp; Mot de passe</span>
        </button>
      </div>

      {/* ─── TAB 1 : IDENTITÉ & CONTACT ───────────────────────────────────── */}
      {activeTab === "general" && (
        <form onSubmit={handleProfileSubmit(onUpdateProfile)} className="space-y-6 animate-in fade-in-50 duration-150">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <User size={18} className="text-blue-600" />
                Informations Personnelles
              </CardTitle>
              <CardDescription>
                Ces coordonnées identifient votre compte sur GOULCOMMUNITY.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Prénom"
                  placeholder="Votre prénom"
                  {...registerProfile("firstName")}
                />
                <Input
                  label="Nom de famille"
                  placeholder="Votre nom"
                  {...registerProfile("lastName")}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Adresse email
                  </label>
                  <input
                    type="email"
                    disabled
                    value={user?.email || ""}
                    className="w-full h-11 px-3 rounded-lg border border-slate-200 bg-slate-50 text-slate-500 text-xs font-medium cursor-not-allowed"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">L&apos;email ne peut être modifié directement.</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nom d&apos;utilisateur (@pseudo)
                  </label>
                  <input
                    type="text"
                    disabled
                    value={user?.username ? `@${user.username}` : ""}
                    className="w-full h-11 px-3 rounded-lg border border-slate-200 bg-slate-50 text-slate-500 text-xs font-medium cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                    <Globe size={13} className="text-blue-600" />
                    Pays
                  </label>
                  <SearchableCountrySelect
                    value={userCountry}
                    onChange={(c) => setUserCountry(c || "TG")}
                    allowAll={false}
                    placeholder="Choisir le pays..."
                  />
                </div>

                <div>
                  <Input
                    label="Ville de résidence"
                    placeholder="Ex: Lomé, Kara, Cotonou..."
                    {...registerProfile("city")}
                  />
                </div>

                <div>
                  <Input
                    label="Téléphone (WhatsApp)"
                    placeholder="Ex: +228 90 00 00 00"
                    {...registerProfile("phone")}
                  />
                </div>
              </div>

              <div>
                <Textarea
                  label="Courte présentation (Bio)"
                  placeholder="Présentez-vous en quelques mots : vos passions, vos ambitions universitaires..."
                  rows={3}
                  {...registerProfile("bio")}
                />
              </div>

              <div className="flex justify-end pt-2">
                <Button type="submit" variant="primary" loading={isProfileSubmitting}>
                  <Save size={16} className="mr-2" />
                  Enregistrer les modifications
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>
      )}

      {/* ─── TAB 2 : PARCOURS ACADÉMIQUE & FORMATIONS UNIVERSITAIRES ──────── */}
      {activeTab === "academic" && (
        <form onSubmit={handleProfileSubmit(onUpdateProfile)} className="space-y-6 animate-in fade-in-50 duration-150">
          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <GraduationCap size={18} className="text-emerald-600" />
                  Formations &amp; Établissements Universitaires
                </CardTitle>
                <CardDescription>
                  Ajoutez vos universités, grandes écoles ou formations (actuelles, passées ou doubles cursus).
                </CardDescription>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddEducation}
                className="border-emerald-200 text-emerald-700 hover:bg-emerald-50 hover:border-emerald-300 font-bold shrink-0 self-start sm:self-auto cursor-pointer"
              >
                <Plus size={15} className="mr-1" />
                Ajouter une université / formation
              </Button>
            </CardHeader>
            <CardContent className="space-y-5">
              {educationsList.length === 0 ? (
                <div className="py-10 text-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/50 space-y-3">
                  <GraduationCap size={36} className="mx-auto text-slate-300" />
                  <p className="text-xs text-slate-500 font-medium max-w-sm mx-auto">
                    Aucune université ou formation renseignée pour l&apos;instant. Cliquez ci-dessous pour ajouter votre premier cursus.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddEducation}
                    className="border-emerald-300 text-emerald-700 hover:bg-emerald-50 text-xs font-bold cursor-pointer"
                  >
                    <Plus size={14} className="mr-1" />
                    Ajouter ma formation universitaire
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {educationsList.map((ed, idx) => (
                    <div
                      key={ed.id}
                      className="p-4 sm:p-5 rounded-2xl border border-slate-200 bg-slate-50/40 hover:bg-slate-50/80 transition-all space-y-4 relative group"
                    >
                      <div className="flex items-center justify-between pb-3 border-b border-slate-200/80">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xs">
                            {idx + 1}
                          </span>
                          <span className="text-xs font-bold text-slate-800">
                            {ed.school ? ed.school : `Formation Universitaire #${idx + 1}`}
                          </span>
                          {ed.current && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200">
                              En cours
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveEducation(ed.id)}
                          className="text-slate-400 hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Supprimer cette formation"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                            <Building2 size={13} className="text-emerald-600" />
                            Université ou Grande École
                          </label>
                          <input
                            type="text"
                            placeholder="Ex: Université de Lomé, ESGIS, Université de Kara..."
                            value={ed.school}
                            onChange={(e) => handleUpdateEducation(ed.id, "school", e.target.value)}
                            className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-100 focus:border-emerald-500"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Niveau / Diplôme visé
                          </label>
                          <input
                            type="text"
                            list="degreeLevelsList"
                            placeholder="Ex: Licence 3, Master 2, Diplôme d'Ingénieur..."
                            value={ed.degree}
                            onChange={(e) => handleUpdateEducation(ed.id, "degree", e.target.value)}
                            className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-100 focus:border-emerald-500"
                          />
                          <datalist id="degreeLevelsList">
                            {DEGREE_LEVELS.map((lvl) => (
                              <option key={lvl} value={lvl} />
                            ))}
                          </datalist>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Filière / Spécialité / Domaine
                          </label>
                          <input
                            type="text"
                            list="studyDomainsList"
                            placeholder="Ex: Génie Logiciel, Droit Privé..."
                            value={ed.field}
                            onChange={(e) => handleUpdateEducation(ed.id, "field", e.target.value)}
                            className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-100 focus:border-emerald-500"
                          />
                          <datalist id="studyDomainsList">
                            {STUDY_DOMAINS.map((d) => (
                              <option key={d} value={d} />
                            ))}
                          </datalist>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                            <Calendar size={13} className="text-slate-500" />
                            Promotion / Année académique
                          </label>
                          <input
                            type="text"
                            placeholder="Ex: 2023 - 2026, Promo 2025..."
                            value={ed.year}
                            onChange={(e) => handleUpdateEducation(ed.id, "year", e.target.value)}
                            className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-100 focus:border-emerald-500"
                          />
                        </div>

                        <div className="flex items-center pt-6">
                          <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                            <input
                              type="checkbox"
                              checked={!!ed.current}
                              onChange={(e) => handleUpdateEducation(ed.id, "current", e.target.checked)}
                              className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500"
                            />
                            <span>Formation en cours</span>
                          </label>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                          Précisions ou Mention (Optionnel)
                        </label>
                        <input
                          type="text"
                          placeholder="Ex: Mention Bien, Major de promotion, Option Intelligence Artificielle..."
                          value={ed.description || ""}
                          onChange={(e) => handleUpdateEducation(ed.id, "description", e.target.value)}
                          className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-100 focus:border-emerald-500"
                        />
                      </div>
                    </div>
                  ))}

                  <div className="flex justify-start pt-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleAddEducation}
                      className="border-dashed border-slate-300 text-slate-600 hover:text-emerald-700 hover:border-emerald-300 text-xs font-bold cursor-pointer"
                    >
                      <Plus size={14} className="mr-1" />
                      Ajouter une autre formation universitaire
                    </Button>
                  </div>
                </div>
              )}

              <div className="flex justify-end pt-4 border-t border-slate-100">
                <Button type="submit" variant="primary" loading={isProfileSubmitting}>
                  <Save size={16} className="mr-2" />
                  Enregistrer mes formations
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>
      )}

      {/* ─── TAB 3 : COMPÉTENCES & EXPÉRIENCES DYNAMIQUES ───────────────── */}
      {activeTab === "skills" && (
        <form onSubmit={handleProfileSubmit(onUpdateProfile)} className="space-y-6 animate-in fade-in-50 duration-150">
          {/* SECTION A : COMPÉTENCES */}
          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <Code2 size={18} className="text-purple-600" />
                  Compétences clés &amp; Savoir-faire
                </CardTitle>
                <CardDescription>
                  Ajoutez vos compétences techniques, associatives ou managériales.
                </CardDescription>
              </div>
              <span className="text-xs font-bold text-purple-700 bg-purple-50 px-2.5 py-1 rounded-full border border-purple-200 shrink-0 self-start sm:self-auto">
                {skillsList.length} compétence(s)
              </span>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Ex: React, Python, Gestion financière, Art oratoire..."
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddSkill();
                    }
                  }}
                  className="flex-1 h-11 px-3 rounded-xl border border-slate-200 text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-purple-100 focus:border-purple-500"
                />
                <Button
                  type="button"
                  onClick={() => handleAddSkill()}
                  className="bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold px-4 h-11 rounded-xl shrink-0 cursor-pointer"
                >
                  <Plus size={15} className="mr-1" />
                  Ajouter
                </Button>
              </div>

              {/* Suggestions rapides */}
              <div>
                <p className="text-[11px] font-bold text-slate-500 mb-2 flex items-center gap-1">
                  <Sparkles size={12} className="text-amber-500" />
                  Suggestions fréquentes pour la vie associative &amp; étudiante :
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {POPULAR_SKILL_SUGGESTIONS.map((sug) => {
                    const alreadyAdded = skillsList.some((s) => s.toLowerCase() === sug.toLowerCase());
                    return (
                      <button
                        key={sug}
                        type="button"
                        disabled={alreadyAdded}
                        onClick={() => handleAddSkill(sug)}
                        className={`text-[11px] px-2.5 py-1 rounded-lg border font-medium transition-all flex items-center gap-1 cursor-pointer ${
                          alreadyAdded
                            ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed"
                            : "bg-white text-slate-700 border-slate-200 hover:border-purple-300 hover:bg-purple-50 hover:text-purple-700"
                        }`}
                      >
                        <Plus size={10} />
                        {sug}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Liste des compétences ajoutées */}
              <div className="pt-2">
                <p className="text-xs font-bold text-slate-700 mb-2">Vos compétences enregistrées :</p>
                {skillsList.length === 0 ? (
                  <p className="text-xs text-slate-400 italic py-2">
                    Aucune compétence ajoutée. Saisissez une compétence ci-dessus ou cliquez sur une suggestion.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {skillsList.map((sk) => (
                      <span
                        key={sk}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-50 border border-purple-200 text-purple-900 text-xs font-semibold shadow-2xs"
                      >
                        <span>{sk}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveSkill(sk)}
                          className="w-4 h-4 rounded-full hover:bg-purple-200 text-purple-600 hover:text-purple-900 flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <X size={11} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* SECTION B : EXPÉRIENCES & PROJETS ASSOCIATIFS */}
          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <Award size={18} className="text-amber-600" />
                  Expériences &amp; Projets Associatifs
                </CardTitle>
                <CardDescription>
                  Ajoutez vos responsabilités passées ou actuelles : bureaux de club, organisation d&apos;événements, stages, projets bénévoles...
                </CardDescription>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddExperience}
                className="border-amber-200 text-amber-800 hover:bg-amber-50 hover:border-amber-300 font-bold shrink-0 self-start sm:self-auto cursor-pointer"
              >
                <Plus size={15} className="mr-1" />
                Ajouter une expérience
              </Button>
            </CardHeader>
            <CardContent className="space-y-5">
              {experiencesList.length === 0 ? (
                <div className="py-10 text-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/50 space-y-3">
                  <Briefcase size={36} className="mx-auto text-slate-300" />
                  <p className="text-xs text-slate-500 font-medium max-w-sm mx-auto">
                    Aucune expérience ajoutée. Mentionnez vos mandats associatifs ou projets d&apos;étudiants pour valoriser votre profil.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddExperience}
                    className="border-amber-300 text-amber-800 hover:bg-amber-50 text-xs font-bold cursor-pointer"
                  >
                    <Plus size={14} className="mr-1" />
                    Ajouter ma première expérience
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {experiencesList.map((exp, idx) => (
                    <div
                      key={exp.id}
                      className="p-4 sm:p-5 rounded-2xl border border-slate-200 bg-slate-50/40 hover:bg-slate-50/80 transition-all space-y-4 relative group"
                    >
                      <div className="flex items-center justify-between pb-3 border-b border-slate-200/80">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-xs">
                            {idx + 1}
                          </span>
                          <span className="text-xs font-bold text-slate-800">
                            {exp.title ? exp.title : `Expérience #${idx + 1}`}
                          </span>
                          {exp.current && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                              En cours
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveExperience(exp.id)}
                          className="text-slate-400 hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Supprimer cette expérience"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Intitulé du poste ou rôle
                          </label>
                          <input
                            type="text"
                            placeholder="Ex: Trésorier Général, Responsable Communication, Chef de projet..."
                            value={exp.title}
                            onChange={(e) => handleUpdateExperience(exp.id, "title", e.target.value)}
                            className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-amber-100 focus:border-amber-500"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Organisation / Club / Entreprise
                          </label>
                          <input
                            type="text"
                            placeholder="Ex: Club Informatique UL, BDE ESGIS, Association des Jeunes..."
                            value={exp.organization}
                            onChange={(e) => handleUpdateExperience(exp.id, "organization", e.target.value)}
                            className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-amber-100 focus:border-amber-500"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                            <Calendar size={13} className="text-slate-500" />
                            Période / Année
                          </label>
                          <input
                            type="text"
                            placeholder="Ex: 2024 - 2025, Septembre 2023 - Présent..."
                            value={exp.period}
                            onChange={(e) => handleUpdateExperience(exp.id, "period", e.target.value)}
                            className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-amber-100 focus:border-amber-500"
                          />
                        </div>

                        <div className="flex items-center pt-5 sm:pt-6">
                          <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                            <input
                              type="checkbox"
                              checked={!!exp.current}
                              onChange={(e) => handleUpdateExperience(exp.id, "current", e.target.checked)}
                              className="w-4 h-4 text-amber-600 rounded border-slate-300 focus:ring-amber-500"
                            />
                            <span>Poste / projet actuellement en cours</span>
                          </label>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Missions &amp; Réalisations
                        </label>
                        <textarea
                          rows={2}
                          placeholder="Ex: Gestion du budget de 2M FCFA, coordination d'une équipe de 8 bénévoles, organisation d'ateliers de formation..."
                          value={exp.description || ""}
                          onChange={(e) => handleUpdateExperience(exp.id, "description", e.target.value)}
                          className="w-full p-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-amber-100 focus:border-amber-500 resize-none leading-relaxed"
                        />
                      </div>
                    </div>
                  ))}

                  <div className="flex justify-start pt-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleAddExperience}
                      className="border-dashed border-slate-300 text-slate-600 hover:text-amber-800 hover:border-amber-300 text-xs font-bold cursor-pointer"
                    >
                      <Plus size={14} className="mr-1" />
                      Ajouter une autre expérience
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* SECTION C : LIENS PROFESSIONNELS */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <LinkIcon size={18} className="text-blue-600" />
                Liens Professionnels &amp; Portfolio
              </CardTitle>
              <CardDescription>
                Partagez vos profils externes pour favoriser le réseautage académique et professionnel.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                    <LinkIcon size={13} className="text-blue-600" />
                    Profil LinkedIn (Optionnel)
                  </label>
                  <input
                    type="url"
                    placeholder="https://linkedin.com/in/votre-profil"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                    {...registerProfile("linkedinUrl")}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                    <LinkIcon size={13} className="text-slate-800" />
                    GitHub ou Portfolio en ligne (Optionnel)
                  </label>
                  <input
                    type="url"
                    placeholder="https://github.com/votre-compte ou site web"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-200 focus:border-slate-500"
                    {...registerProfile("githubUrl")}
                  />
                </div>
              </div>

              <div className="flex justify-end pt-4 border-t border-slate-100">
                <Button type="submit" variant="primary" loading={isProfileSubmitting}>
                  <Save size={16} className="mr-2" />
                  Enregistrer les compétences &amp; expériences
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>
      )}

      {/* ─── TAB 4 : SÉCURITÉ ──────────────────────────────────────────────── */}
      {activeTab === "security" && (
        <form onSubmit={handlePasswordSubmit(onUpdatePassword)} className="space-y-6 animate-in fade-in-50 duration-150">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Lock size={18} className="text-amber-600" />
                Sécurité &amp; Mot de passe
              </CardTitle>
              <CardDescription>
                Modifiez votre mot de passe pour sécuriser l&apos;accès à votre compte.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                label="Mot de passe actuel"
                type="password"
                placeholder="••••••••"
                error={passwordErrors.currentPassword?.message as string}
                {...registerPassword("currentPassword")}
              />
              <Input
                label="Nouveau mot de passe"
                type="password"
                placeholder="Au moins 8 caractères"
                error={passwordErrors.newPassword?.message as string}
                {...registerPassword("newPassword")}
              />
              <Input
                label="Confirmer le nouveau mot de passe"
                type="password"
                placeholder="••••••••"
                error={passwordErrors.confirmPassword?.message as string}
                {...registerPassword("confirmPassword")}
              />

              <div className="flex justify-end pt-2">
                <Button type="submit" variant="primary" loading={isPasswordSubmitting}>
                  <Save size={16} className="mr-2" />
                  Mettre à jour le mot de passe
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>
      )}

      {/* Suppression de compte — exigée par Google Play. */}
      <Card className="mt-6 border-rose-200 dark:border-rose-500/30">
        <CardContent className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              Supprimer mon compte
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 max-w-md">
              Efface définitivement votre profil, vos publications et vos accès.
              Cette action est irréversible.
            </p>
          </div>
          <DeleteAccountButton />
        </CardContent>
      </Card>
    </div>
  );
}
