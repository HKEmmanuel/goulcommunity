"use client";

import { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Settings,
  Save,
  Globe,
  Newspaper,
  ArrowRight,
  ArrowLeft,
  Camera,
  Image as ImageIcon,
  Building2,
  Send,
  CheckCircle,
  Clock,
  Unlink,
  Loader2,
  Trash2,
  Layers,
  School,
  Search,
  Check,
  X,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { toast } from "sonner";
import { uploadFile } from "@/lib/upload";
import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { COUNTRIES, getCountryName, getCitiesForCountry } from "@/lib/geo";
import CountryFlag from "@/components/shared/CountryFlag";
import SearchableCountrySelect from "@/components/shared/SearchableCountrySelect";

const clubSettingsSchema = z.object({
  name: z.string().min(2, "Le nom doit contenir au moins 2 caractères"),
  description: z.string().min(10, "La description doit contenir au moins 10 caractères"),
  longDescription: z.string().optional(),
  motto: z.string().optional(),
  foundedYear: z.string().optional(),
  meetingPlace: z.string().optional(),
  meetingSchedule: z.string().optional(),
  membershipFee: z.string().optional(),
  targetAudience: z.string().optional(),
  registrationNumber: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email("Email invalide").optional().or(z.literal("")),
  website: z.string().url("URL invalide").optional().or(z.literal("")),
  facebook: z.string().optional(),
  linkedin: z.string().optional(),
  instagram: z.string().optional(),
  whatsapp: z.string().optional(),
});

type ClubSettingsForm = z.infer<typeof clubSettingsSchema>;

interface SearchedInstitution {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
  city: string | null;
  country: string;
}

export default function ClubParametresPage() {
  const params = useParams();
  const router = useRouter();
  const clubId = params.clubId as string;

  const [club, setClub] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Logo & Banner state
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  const logoInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  // Affiliation state
  const [affiliationData, setAffiliationData] = useState<{
    parentClub: any;
    parentInstitution: any;
    subClubs: any[];
    outgoingAffiliations: any[];
    incomingAffiliations: any[];
    candidateClubs: any[];
    clubCountry: string;
  } | null>(null);

  // Target type selection: "INSTITUTION" or "CLUB"
  const [targetType, setTargetType] = useState<"INSTITUTION" | "CLUB">("INSTITUTION");

  // Institution search & selection
  const [selectedSearchCountry, setSelectedSearchCountry] = useState<string>("TG");
  const [institutionQuery, setInstitutionQuery] = useState("");
  const [institutionSuggestions, setInstitutionSuggestions] = useState<SearchedInstitution[]>([]);
  const [searchingInstitutions, setSearchingInstitutions] = useState(false);
  const [selectedInstitution, setSelectedInstitution] = useState<SearchedInstitution | null>(null);

  // Club selection
  const [selectedTargetClubId, setSelectedTargetClubId] = useState<string>("");

  // Affiliation request message & status
  const [affiliationMessage, setAffiliationMessage] = useState<string>("");
  const [sendingAffiliation, setSendingAffiliation] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Club location state
  const [clubCountry, setClubCountry] = useState<string | null>(null);
  const [clubCity, setClubCity] = useState<string>("");
  const [clubCustomCity, setClubCustomCity] = useState<string>("");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ClubSettingsForm>({
    resolver: zodResolver(clubSettingsSchema),
  });

  const loadClubData = () => {
    if (!clubId) return;
    setLoading(true);
    fetch(`/api/clubs/${clubId}`)
      .then((res) => res.json())
      .then((data) => {
        const c = data.club || data;
        setClub(c);
        setLogoUrl(c.logo || null);
        setCoverUrl(c.coverImage || null);
        setClubCountry(c.country || null);
        if (c.city && c.country && getCitiesForCountry(c.country).includes(c.city)) {
          setClubCity(c.city);
          setClubCustomCity("");
        } else if (c.city) {
          setClubCity("__CUSTOM__");
          setClubCustomCity(c.city);
        } else {
          setClubCity("");
          setClubCustomCity("");
        }
        let sLinks: any = {};
        if (c.socialLinks) {
          try {
            sLinks = typeof c.socialLinks === "string" ? JSON.parse(c.socialLinks) : c.socialLinks;
          } catch {}
        }
        reset({
          name: c.name || "",
          description: c.description || "",
          longDescription: c.longDescription || "",
          motto: c.motto || "",
          foundedYear: c.foundedYear || "",
          meetingPlace: c.meetingPlace || "",
          meetingSchedule: c.meetingSchedule || "",
          membershipFee: c.membershipFee || "",
          targetAudience: c.targetAudience || "",
          registrationNumber: c.registrationNumber || "",
          phone: c.phone || "",
          email: c.email || "",
          website: c.website || "",
          facebook: sLinks.facebook || "",
          linkedin: sLinks.linkedin || "",
          instagram: sLinks.instagram || "",
          whatsapp: sLinks.whatsapp || "",
        });
      })
      .catch(() => {
        toast.error("Impossible de charger le club.");
      })
      .finally(() => setLoading(false));

    loadAffiliations();
  };

  const loadAffiliations = () => {
    fetch(`/api/clubs/${clubId}/affiliations`)
      .then((res) => res.json())
      .then((data) => {
        if (!data.error) {
          setAffiliationData(data);
          if (data.candidateClubs?.length > 0) {
            setSelectedTargetClubId(data.candidateClubs[0].id);
          }
          if (data.clubCountry) {
            setSelectedSearchCountry(data.clubCountry);
          }
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadClubData();
  }, [clubId, reset]);

  // Institution live search with debounce
  useEffect(() => {
    if (!institutionQuery.trim() || institutionQuery.trim().length < 2) {
      setInstitutionSuggestions([]);
      return;
    }

    const timer = setTimeout(() => {
      setSearchingInstitutions(true);
      const countryParam = selectedSearchCountry ? `&country=${selectedSearchCountry}` : "";
      fetch(`/api/institutions/search?q=${encodeURIComponent(institutionQuery.trim())}${countryParam}`)
        .then((res) => res.json())
        .then((data) => {
          setInstitutionSuggestions(data.institutions || []);
        })
        .catch(() => setInstitutionSuggestions([]))
        .finally(() => setSearchingInstitutions(false));
    }, 300);

    return () => clearTimeout(timer);
  }, [institutionQuery, selectedSearchCountry]);

  // Upload du logo — passe par le helper commun (contrat `file` / `{ url }`).
  const handleLogoUpload = async (file: File) => {
    setUploadingLogo(true);

    try {
      const uploaded = await uploadFile(file);
      setLogoUrl(uploaded.url);

      // Enregistrement immédiat sur le club.
      const response = await fetch(`/api/clubs/${clubId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ logo: uploaded.url }),
      });

      if (!response.ok) throw new Error("Le logo a été envoyé mais n'a pas pu être enregistré.");

      toast.success("Logo mis à jour avec succès !");
    } catch (err: any) {
      toast.error(err.message || "Erreur lors du téléversement du logo");
    } finally {
      setUploadingLogo(false);
      if (logoInputRef.current) logoInputRef.current.value = "";
    }
  };

  // Upload de la bannière — même chemin.
  const handleCoverUpload = async (file: File) => {
    setUploadingCover(true);

    try {
      const uploaded = await uploadFile(file);
      setCoverUrl(uploaded.url);

      const response = await fetch(`/api/clubs/${clubId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ coverImage: uploaded.url }),
      });

      if (!response.ok) throw new Error("La bannière a été envoyée mais n'a pas pu être enregistrée.");

      toast.success("Bannière mise à jour avec succès !");
    } catch (err: any) {
      toast.error(err.message || "Erreur lors du téléversement de la bannière");
    } finally {
      setUploadingCover(false);
      if (coverInputRef.current) coverInputRef.current.value = "";
    }
  };

  // Submit Text Settings
  const onSubmit = async (data: ClubSettingsForm) => {
    try {
      const effectiveClubCity = clubCity === "__CUSTOM__" ? clubCustomCity.trim() : clubCity.trim();

      const res = await fetch(`/api/clubs/${clubId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.name,
          description: data.description,
          longDescription: data.longDescription || null,
          motto: data.motto || null,
          foundedYear: data.foundedYear || null,
          meetingPlace: data.meetingPlace || null,
          meetingSchedule: data.meetingSchedule || null,
          membershipFee: data.membershipFee || null,
          targetAudience: data.targetAudience || null,
          registrationNumber: data.registrationNumber || null,
          socialLinks: JSON.stringify({
            facebook: data.facebook?.trim() || undefined,
            linkedin: data.linkedin?.trim() || undefined,
            instagram: data.instagram?.trim() || undefined,
            whatsapp: data.whatsapp?.trim() || undefined,
          }),
          phone: data.phone || null,
          email: data.email || null,
          website: data.website || null,
          country: clubCountry || null,
          city: effectiveClubCity || null,
          logo: logoUrl,
          coverImage: coverUrl,
        }),
      });

      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Erreur lors de la sauvegarde");

      const updated = result.club || result;
      setClub(updated);
      toast.success("Paramètres du club enregistrés avec succès !");
    } catch (err: unknown) {
      const error = err as Error;
      toast.error(error.message || "Erreur lors de la sauvegarde");
    }
  };

  // Submit Affiliation Request
  const handleSendAffiliation = async (e: React.FormEvent) => {
    e.preventDefault();

    const targetId = targetType === "INSTITUTION" ? selectedInstitution?.id : selectedTargetClubId;

    if (!targetId) {
      toast.error(
        targetType === "INSTITUTION"
          ? "Veuillez sélectionner un établissement"
          : "Veuillez sélectionner un club"
      );
      return;
    }

    setSendingAffiliation(true);
    try {
      const res = await fetch(`/api/clubs/${clubId}/affiliations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetType,
          targetId,
          message: affiliationMessage,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur lors de l'envoi de la demande");

      toast.success(data.message || "Demande de rattachement envoyée !");
      setAffiliationMessage("");
      setSelectedInstitution(null);
      setInstitutionQuery("");
      loadAffiliations();
    } catch (err: any) {
      toast.error(err.message || "Erreur lors de l'envoi");
    } finally {
      setSendingAffiliation(false);
    }
  };

  // Cancel Affiliation Request
  const handleCancelRequest = async (requestId: string) => {
    setActionLoading(true);
    try {
      const res = await fetch(`/api/clubs/${clubId}/affiliations`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId,
          action: "CANCEL",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      toast.success("Demande annulée.");
      loadAffiliations();
    } catch (err: any) {
      toast.error(err.message || "Erreur lors de l'annulation");
    } finally {
      setActionLoading(false);
    }
  };

  // Detach Club from Institution
  const handleDetachInstitution = async () => {
    if (!confirm("Voulez-vous vraiment détacher votre club de cet établissement ?")) return;

    setActionLoading(true);
    try {
      const res = await fetch(`/api/clubs/${clubId}/affiliations?type=INSTITUTION`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      toast.success(data.message || "Club détaché de l'établissement.");
      loadClubData();
    } catch (err: any) {
      toast.error(err.message || "Erreur");
    } finally {
      setActionLoading(false);
    }
  };

  // Detach Club from Parent Club
  const handleDetachClub = async () => {
    if (!confirm("Voulez-vous vraiment détacher votre club du club principal ?")) return;

    setActionLoading(true);
    try {
      const res = await fetch(`/api/clubs/${clubId}/affiliations?type=CLUB`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      toast.success(data.message || "Club détaché.");
      loadClubData();
    } catch (err: any) {
      toast.error(err.message || "Erreur");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-slate-200 rounded-xl w-64" />
          <div className="h-64 bg-slate-100 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!club) {
    return (
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm p-10 text-center space-y-4">
        <p className="text-slate-500 dark:text-slate-400 text-sm">Club introuvable ou accès refusé.</p>
        <Link href="/dashboard/mes-clubs">
          <Button variant="outline" className="gap-2">
            <ArrowLeft size={14} />
            Retour à mes clubs
          </Button>
        </Link>
      </div>
    );
  }

  // Pending outgoing requests
  const pendingRequests =
    affiliationData?.outgoingAffiliations?.filter((r) => r.status === "PENDING") || [];

  return (
    <div className="space-y-8">
      {/* Hidden file inputs */}
      <input
        ref={logoInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.[0]) handleLogoUpload(e.target.files[0]);
        }}
      />
      <input
        ref={coverInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.[0]) handleCoverUpload(e.target.files[0]);
        }}
      />

      {/* Breadcrumb */}
      <div className="flex items-center gap-2 pb-4 border-b border-[#E2E8F0]">
        <Link
          href="/dashboard/mes-clubs"
          className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:text-slate-100 transition-colors"
        >
          Mes clubs
        </Link>
        <ArrowRight size={12} className="text-slate-500 dark:text-slate-400" />
        <span className="text-xs text-slate-900 dark:text-slate-100 font-semibold truncate max-w-[180px]">
          {club.name}
        </span>
        <ArrowRight size={12} className="text-slate-500 dark:text-slate-400" />
        <span className="text-xs text-slate-900 dark:text-slate-100 font-semibold">Paramètres</span>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Settings size={24} className="text-[#202A8D]" />
            Paramètres du club
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Gérez l&apos;identité visuelle, les informations et les rattachements de{" "}
            <strong className="text-slate-900 dark:text-slate-100">{club.name}</strong>.
          </p>
        </div>

        {/* Quick actions */}
        <div className="flex items-center gap-2 shrink-0">
          {club.slug && (
            <>
              <Link href={`/clubs/${club.slug}`} target="_blank">
                <Button variant="outline" size="sm" className="gap-1.5 text-xs">
                  <Globe size={13} />
                  Page publique
                </Button>
              </Link>
              <Link href={`/gestion/club/${club.slug}/publications`}>
                <Button variant="outline" size="sm" className="gap-1.5 text-xs">
                  <Newspaper size={13} />
                  Publications
                </Button>
              </Link>
            </>
          )}
        </div>
      </div>

      {/* 1. SECTION LOGO ET BANNIÈRE */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <ImageIcon size={18} className="text-[#B45F2C]" />
            Identité visuelle (Logo &amp; Bannière)
          </CardTitle>
          <CardDescription>
            Personnalisez l&apos;image de couverture et le logo affichés sur votre page publique et vos annonces.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Banner Container */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              Bannière de couverture
            </label>
            <div
              className="relative w-full h-44 sm:h-52 rounded-2xl overflow-hidden bg-gradient-to-r from-slate-800 to-blue-900 border border-slate-200 shadow-inner group"
              style={{
                backgroundImage: coverUrl ? `url(${coverUrl})` : undefined,
                backgroundSize: "cover",
                backgroundPosition: "center",
              }}
            >
              {/* Overlay hover action */}
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  loading={uploadingCover}
                  onClick={() => coverInputRef.current?.click()}
                  className="gap-2"
                >
                  <Camera size={14} />
                  Changer la bannière
                </Button>
                {coverUrl && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="bg-white/90 text-red-600 hover:bg-red-50 hover:text-red-700 border-none gap-1.5"
                    onClick={() => {
                      setCoverUrl(null);
                      fetch(`/api/clubs/${clubId}`, {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ coverImage: null }),
                      }).then(() => toast.success("Bannière retirée."));
                    }}
                  >
                    <Trash2 size={13} />
                    Retirer
                  </Button>
                )}
              </div>

              {/* Logo container overlaid on banner */}
              <div className="absolute bottom-4 left-6 flex items-end gap-3 z-10">
                <div className="relative group/logo">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-white border-4 border-white shadow-xl overflow-hidden flex items-center justify-center">
                    {logoUrl ? (
                      <img
                        src={logoUrl}
                        alt="Logo"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-[#202A8D] text-white flex items-center justify-center text-3xl font-black">
                        {club.name.charAt(0)}
                      </div>
                    )}
                  </div>
                  {/* Camera overlay on logo */}
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    disabled={uploadingLogo}
                    className="absolute inset-0 bg-black/50 rounded-2xl opacity-0 group-hover/logo:opacity-100 transition-opacity flex flex-col items-center justify-center text-white text-[10px] font-bold gap-1 cursor-pointer"
                  >
                    {uploadingLogo ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <>
                        <Camera size={16} />
                        Modifier
                      </>
                    )}
                  </button>
                </div>

                <div className="bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-xl text-white">
                  <p className="text-xs font-bold leading-tight">{club.name}</p>
                  <p className="text-[10px] text-slate-300">Format recommandé : 1200x400 (bannière), 400x400 (logo)</p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              loading={uploadingLogo}
              onClick={() => logoInputRef.current?.click()}
              className="gap-2 text-xs"
            >
              <Camera size={14} className="text-blue-600" />
              Téléverser un nouveau logo
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              loading={uploadingCover}
              onClick={() => coverInputRef.current?.click()}
              className="gap-2 text-xs"
            >
              <ImageIcon size={14} className="text-[#B45F2C]" />
              Téléverser une nouvelle bannière
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 2. SECTION RATTACHEMENT (Établissement ou Club) */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Building2 size={18} className="text-indigo-600" />
            Rattachement &amp; Affiliation
          </CardTitle>
          <CardDescription>
            Rattachez votre club à un établissement d&apos;enseignement supérieur (université, école) ou à un autre club (club principal ou ordinaire). Une validation par le gestionnaire de la cible est nécessaire.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Section: Current Attached Institution */}
          {affiliationData?.parentInstitution && (
            <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Avatar
                  src={affiliationData.parentInstitution.logo}
                  firstName={affiliationData.parentInstitution.name}
                  size="md"
                  className="ring-2 ring-blue-300"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-blue-900 uppercase tracking-wider flex items-center gap-1">
                      <School size={13} className="text-blue-700" /> Établissement de rattachement
                    </span>
                    <CheckCircle size={14} className="text-blue-600" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 mt-0.5">
                    {affiliationData.parentInstitution.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {affiliationData.parentInstitution.city ? `${affiliationData.parentInstitution.city}, ` : ""}
                    {affiliationData.parentInstitution.country || "Togo"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Link href={`/etablissements/${affiliationData.parentInstitution.slug}`} target="_blank">
                  <Button variant="outline" size="sm" className="text-xs bg-white">
                    Voir la page
                  </Button>
                </Link>
                <Button
                  variant="outline"
                  size="sm"
                  loading={actionLoading}
                  onClick={handleDetachInstitution}
                  className="text-xs text-rose-600 border-rose-200 hover:bg-rose-50 gap-1.5"
                >
                  <Unlink size={13} />
                  Se détacher
                </Button>
              </div>
            </div>
          )}

          {/* Section: Current Attached Parent Club */}
          {affiliationData?.parentClub && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Avatar
                  src={affiliationData.parentClub.logo}
                  firstName={affiliationData.parentClub.name}
                  size="md"
                  className="ring-2 ring-emerald-300"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-1">
                      <Layers size={13} className="text-emerald-700" /> Club de tutelle (Principal)
                    </span>
                    <CheckCircle size={14} className="text-emerald-600" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 mt-0.5">
                    {affiliationData.parentClub.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Votre club fonctionne sous l&apos;égide de ce club.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Link href={`/clubs/${affiliationData.parentClub.slug}`} target="_blank">
                  <Button variant="outline" size="sm" className="text-xs bg-white">
                    Voir la page
                  </Button>
                </Link>
                <Button
                  variant="outline"
                  size="sm"
                  loading={actionLoading}
                  onClick={handleDetachClub}
                  className="text-xs text-rose-600 border-rose-200 hover:bg-rose-50 gap-1.5"
                >
                  <Unlink size={13} />
                  Se détacher
                </Button>
              </div>
            </div>
          )}

          {/* Pending Outgoing Requests */}
          {pendingRequests.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-800 flex items-center gap-1.5">
                <Clock size={13} className="text-amber-600" />
                Demandes de rattachement en attente de validation ({pendingRequests.length})
              </h4>
              <div className="space-y-2">
                {pendingRequests.map((req) => {
                  const targetName =
                    req.targetType === "INSTITUTION"
                      ? req.targetInstitution?.name
                      : req.targetClub?.name;
                  const targetLogo =
                    req.targetType === "INSTITUTION"
                      ? req.targetInstitution?.logo
                      : req.targetClub?.logo;

                  return (
                    <div
                      key={req.id}
                      className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <Avatar src={targetLogo} firstName={targetName || "Cible"} size="sm" />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-200 text-amber-900 uppercase">
                              {req.targetType === "INSTITUTION" ? "Établissement" : "Club"}
                            </span>
                            <span className="text-xs font-bold text-slate-900">{targetName}</span>
                          </div>
                          {req.message && (
                            <p className="text-xs text-slate-600 italic mt-0.5">
                              &quot;{req.message}&quot;
                            </p>
                          )}
                          <p className="text-[10px] text-amber-800/80 mt-0.5">
                            En attente de validation par les gestionnaires de la cible.
                          </p>
                        </div>
                      </div>

                      <Button
                        variant="outline"
                        size="sm"
                        loading={actionLoading}
                        onClick={() => handleCancelRequest(req.id)}
                        className="text-xs text-slate-600 hover:bg-amber-100 shrink-0 self-end sm:self-center"
                      >
                        Annuler la demande
                      </Button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Form to submit a new attachment request */}
          <div className="pt-2 border-t border-slate-100 space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Faire une nouvelle demande de rattachement
            </h4>

            {/* Target Type Selector Tabs */}
            <div className="flex items-center gap-2 p-1 bg-slate-100 rounded-xl w-fit">
              <button
                type="button"
                onClick={() => setTargetType("INSTITUTION")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  targetType === "INSTITUTION"
                    ? "bg-white text-blue-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <School size={14} />
                À un établissement (Université / École)
              </button>
              <button
                type="button"
                onClick={() => setTargetType("CLUB")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  targetType === "CLUB"
                    ? "bg-white text-indigo-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Building2 size={14} />
                À un autre club (Principal ou ordinaire)
              </button>
            </div>

            <form onSubmit={handleSendAffiliation} className="space-y-4 max-w-xl">
              {/* Option A: Search institution with autocomplete */}
              {targetType === "INSTITUTION" ? (
                <div className="space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <label className="block text-xs font-bold text-slate-700">
                      Rechercher une université ou école
                    </label>
                    <span className="text-[11px] text-slate-500">
                      Pays sélectionné : <strong><CountryFlag code={selectedSearchCountry} className="w-[14px] h-[10px] align-[-1px]" /> {getCountryName(selectedSearchCountry)}</strong>
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Saisissez le nom ou le sigle pour voir les propositions en direct.
                  </p>

                  {/* Selected Institution Preview */}
                  {selectedInstitution ? (
                    <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <Avatar
                          src={selectedInstitution.logo}
                          firstName={selectedInstitution.name}
                          size="sm"
                        />
                        <div>
                          <p className="text-xs font-bold text-slate-900">{selectedInstitution.name}</p>
                          <p className="text-[10px] text-slate-500">
                            {selectedInstitution.city ? `${selectedInstitution.city}, ` : ""}
                            <CountryFlag code={selectedInstitution.country} className="w-[14px] h-[10px] align-[-1px]" /> {getCountryName(selectedInstitution.country)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedInstitution(null)}
                        className="text-slate-400 hover:text-rose-600 p-1"
                        title="Changer d'établissement"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex flex-col sm:flex-row gap-2">
                        {/* Searchable Country Selector with all 194 countries */}
                        <div className="w-full sm:w-56 shrink-0">
                          <SearchableCountrySelect
                            value={selectedSearchCountry}
                            onChange={(c) => setSelectedSearchCountry(c || "")}
                            allowAll={true}
                            allLabel="Tous les pays"
                            placeholder="Chercher un pays..."
                          />
                        </div>

                        {/* Search Input */}
                        <div className="relative flex-1">
                          <Search
                            size={15}
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                          />
                          <input
                            type="text"
                            value={institutionQuery}
                            onChange={(e) => setInstitutionQuery(e.target.value)}
                            placeholder="Nom de l'école (ex: ESGIS, UL, UAC...)"
                            className="w-full text-xs font-medium pl-9 pr-8 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                          {searchingInstitutions && (
                            <Loader2
                              size={14}
                              className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-slate-400"
                            />
                          )}
                        </div>
                      </div>

                      {/* Dropdown Suggestions */}
                      {institutionSuggestions.length > 0 && (
                        <div className="absolute z-20 top-full mt-1.5 left-0 right-0 bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden max-h-56 overflow-y-auto divide-y divide-slate-100">
                          {institutionSuggestions.map((inst) => (
                            <button
                              key={inst.id}
                              type="button"
                              onClick={() => {
                                setSelectedInstitution(inst);
                                setInstitutionSuggestions([]);
                                setInstitutionQuery("");
                              }}
                              className="w-full p-2.5 text-left hover:bg-blue-50 flex items-center justify-between gap-3 transition-colors"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <Avatar src={inst.logo} firstName={inst.name} size="sm" />
                                <div className="truncate">
                                  <p className="text-xs font-bold text-slate-900 truncate">
                                    {inst.name}
                                  </p>
                                  <p className="text-[10px] text-slate-500">
                                    {inst.city ? `${inst.city}, ` : ""}
                                    {inst.country}
                                  </p>
                                </div>
                              </div>
                              <span className="text-[10px] text-blue-600 font-bold shrink-0">
                                Choisir
                              </span>
                            </button>
                          ))}
                        </div>
                      )}

                      {institutionQuery.trim().length >= 2 &&
                        !searchingInstitutions &&
                        institutionSuggestions.length === 0 && (
                          <div className="absolute z-20 top-full mt-1.5 left-0 right-0 bg-white p-3 rounded-xl border border-slate-200 shadow-md text-xs text-slate-500 text-center">
                            Aucun établissement trouvé pour &quot;{institutionQuery}&quot; au{" "}
                            {affiliationData?.clubCountry || "Togo"}.
                          </div>
                        )}
                    </div>
                  )}
                </div>
              ) : (
                /* Option B: Select Candidate Club */
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">
                    Sélectionnez le club auquel vous rattacher
                  </label>
                  {affiliationData?.candidateClubs && affiliationData.candidateClubs.length > 0 ? (
                    <select
                      value={selectedTargetClubId}
                      onChange={(e) => setSelectedTargetClubId(e.target.value)}
                      className="w-full text-xs font-medium px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      {affiliationData.candidateClubs.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} {c.institution?.name ? `(${c.institution.name})` : ""} {c.isOfficial ? "★ Club Officiel" : ""}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-500">
                      Aucun autre club disponible pour l&apos;affiliation pour le moment.
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Message ou motif de la demande (optionnel)
                </label>
                <Textarea
                  value={affiliationMessage}
                  onChange={(e) => setAffiliationMessage(e.target.value)}
                  placeholder={
                    targetType === "INSTITUTION"
                      ? "Ex: Bonjour, nous sommes le club des étudiants développeurs et souhaitons être reconnus officiellement par votre établissement..."
                      : "Ex: Bonjour, nous souhaitons rattacher notre club à votre structure pour coordonner nos activités..."
                  }
                  rows={3}
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                size="sm"
                loading={sendingAffiliation}
                disabled={
                  targetType === "INSTITUTION"
                    ? !selectedInstitution
                    : !affiliationData?.candidateClubs || affiliationData.candidateClubs.length === 0
                }
                className="gap-2"
              >
                <Send size={14} />
                Envoyer la demande de rattachement
              </Button>
            </form>
          </div>

          {/* Sub-clubs if this club is itself a main club */}
          {affiliationData?.subClubs && affiliationData.subClubs.length > 0 && (
            <div className="pt-4 border-t border-slate-100">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-2">
                <Layers size={14} className="text-indigo-600" />
                Clubs affiliés à ce club ({affiliationData.subClubs.length})
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {affiliationData.subClubs.map((sub) => (
                  <div
                    key={sub.id}
                    className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar src={sub.logo} firstName={sub.name} size="sm" />
                      <div className="truncate">
                        <p className="text-xs font-bold text-slate-900 truncate">{sub.name}</p>
                        <p className="text-[10px] text-slate-400 truncate">{sub.description}</p>
                      </div>
                    </div>
                    <Link href={`/clubs/${sub.slug}`} target="_blank">
                      <Button variant="outline" size="sm" className="text-[10px] px-2 py-0.5 h-auto">
                        Voir
                      </Button>
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 3. SECTION INFORMATIONS TEXTUELLES */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Informations générales &amp; Contact</CardTitle>
          <CardDescription>
            Ces informations sont affichées sur la page publique de votre club.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <Input
              label="Nom du club *"
              placeholder="Ex: Club Informatique de l'UL"
              error={errors.name?.message}
              {...register("name")}
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label="Devise ou Slogan"
                placeholder="Ex: Innover, Partager, Exceller"
                {...register("motto")}
              />
              <Input
                label="Année de création"
                placeholder="Ex: 2021"
                {...register("foundedYear")}
              />
              <Input
                label="N° d'agrément officiel (Facultatif)"
                placeholder="Ex: AGR-2023-UL-042"
                {...register("registrationNumber")}
              />
            </div>

            <Textarea
              label="Description courte *"
              placeholder="Décrivez brièvement votre club..."
              error={errors.description?.message}
              {...register("description")}
            />

            <Textarea
              label="Description longue"
              placeholder="Historique, objectifs, activités proposées..."
              {...register("longDescription")}
            />

            {/* Fonctionnement & Vie associative */}
            <div className="pt-2 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Fonctionnement &amp; Vie associative
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Local ou Salle de réunion"
                  placeholder="Ex: Bâtiment Informatique Salle 12"
                  {...register("meetingPlace")}
                />
                <Input
                  label="Jours &amp; Horaires des rencontres"
                  placeholder="Ex: Tous les mercredis à 17h"
                  {...register("meetingSchedule")}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Cotisation / Frais d'adhésion"
                  placeholder="Ex: 2 000 FCFA / an (Gratuit pour les L1)"
                  {...register("membershipFee")}
                />
                <Input
                  label="Public cible / Critères d'admission"
                  placeholder="Ex: Tous les étudiants inscrits à l'UL"
                  {...register("targetAudience")}
                />
              </div>
            </div>

            {/* Localisation optionnelle du club */}
            <div className="pt-2 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Localisation du club (Optionnelle)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-900 dark:text-slate-100 mb-1">
                    Pays d&apos;implantation <span className="text-slate-500 dark:text-slate-400 font-normal">(optionnel)</span>
                  </label>
                  <SearchableCountrySelect
                    value={clubCountry}
                    onChange={(c) => {
                      setClubCountry(c);
                      setClubCity("");
                      setClubCustomCity("");
                    }}
                    allowAll={true}
                    allLabel="Non spécifié"
                    placeholder="Sélectionner ou chercher le pays..."
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-900 dark:text-slate-100 mb-1">
                    Ville d&apos;implantation <span className="text-slate-500 dark:text-slate-400 font-normal">(optionnel)</span>
                  </label>
                  {clubCountry && getCitiesForCountry(clubCountry).length > 0 ? (
                    <div className="space-y-1.5">
                      <select
                        value={clubCity}
                        onChange={(e) => setClubCity(e.target.value)}
                        className="w-full text-xs font-medium px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-2xs cursor-pointer"
                      >
                        <option value="">Sélectionner une ville...</option>
                        {getCitiesForCountry(clubCountry).map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                        <option value="__CUSTOM__">+ Autre ville...</option>
                      </select>
                      {clubCity === "__CUSTOM__" && (
                        <Input
                          placeholder="Saisissez le nom de la ville..."
                          value={clubCustomCity}
                          onChange={(e) => setClubCustomCity(e.target.value)}
                        />
                      )}
                    </div>
                  ) : (
                    <Input
                      placeholder="Ex: Lomé, Cotonou, Abidjan..."
                      value={clubCity}
                      onChange={(e) => setClubCity(e.target.value)}
                    />
                  )}
                </div>
              </div>
            </div>

            <div className="pt-2 space-y-4">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Informations de contact
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Téléphone"
                  placeholder="+228 90 00 00 00"
                  error={errors.phone?.message}
                  {...register("phone")}
                />
                <Input
                  label="Email"
                  type="email"
                  placeholder="contact@monclub.tg"
                  error={errors.email?.message}
                  {...register("email")}
                />
              </div>
              <Input
                label="Site web"
                placeholder="https://monclub.tg"
                error={errors.website?.message}
                {...register("website")}
              />
            </div>

            {/* Réseaux Sociaux & Canaux */}
            <div className="pt-2 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Réseaux Sociaux &amp; Canaux Officiels
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Lien Page Facebook"
                  placeholder="https://facebook.com/..."
                  {...register("facebook")}
                />
                <Input
                  label="Lien Page LinkedIn"
                  placeholder="https://linkedin.com/company/..."
                  {...register("linkedin")}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Lien Compte Instagram"
                  placeholder="https://instagram.com/..."
                  {...register("instagram")}
                />
                <Input
                  label="Lien Groupe ou Contact WhatsApp"
                  placeholder="https://chat.whatsapp.com/..."
                  {...register("whatsapp")}
                />
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2 border-t border-[#E2E8F0]">
              <Button
                type="submit"
                variant="primary"
                loading={isSubmitting}
                className="gap-2"
              >
                <Save size={16} />
                Enregistrer les informations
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
