"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import {
  GraduationCap,
  ShieldCheck,
  PauseCircle,
  Search,
  Plus,
  MapPin,
  Globe,
  Edit,
  Trash2,
  CheckCircle2,
  X,
  ExternalLink,
  Camera,
  Layers,
  Building,
  School,
  Sparkles,
  Users,
  Eye,
  Filter,
  Upload,
  Download,
  FileSpreadsheet,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Avatar } from "@/components/ui/avatar";
import { VERIFICATION_STATUS_LABELS } from "@/lib/utils";
import { COUNTRIES, getCountry, getCountryName, getCitiesForCountry } from "@/lib/geo";
import CountryFlag from "@/components/shared/CountryFlag";
import SearchableCountrySelect from "@/components/shared/SearchableCountrySelect";
import SearchableCitySelect from "@/components/shared/SearchableCitySelect";
import { toast } from "sonner";

interface Institution {
  id: string;
  name: string;
  slug: string;
  country: string;
  city: string | null;
  logo: string | null;
  coverImage: string | null;
  description: string | null;
  longDescription: string | null;
  type?: string | null;
  motto?: string | null;
  foundedYear?: number | null;
  accreditations?: string | null;
  campusList?: string | null;
  faculties?: string | null;
  domains?: string | null;
  programs?: string | null;
  socialLinks?: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  verificationStatus: string;
  isActive: boolean;
  categoryId: string | null;
  category: { id: string; name: string } | null;
  subscriberCount: number;
  _count?: { clubs: number; subscriptions: number; posts: number };
}

interface Category {
  id: string;
  name: string;
}

export default function AdminInstitutionsPage() {
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const [selectedCountry, setSelectedCountry] = useState<string>("ALL");
  const [selectedCity, setSelectedCity] = useState<string>("ALL");
  const [selectedContinent, setSelectedContinent] = useState<string>("ALL");

  // Server-side pagination and platform-wide figures
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [stats, setStats] = useState({ total: 0, countries: 0, cities: 0, verified: 0 });
  const [countryOptions, setCountryOptions] = useState<{ code: string; name?: string | null; continent?: string | null; count: number }[]>([]);
  const [continentOptions, setContinentOptions] = useState<{ code: string; name?: string | null; count: number }[]>([]);
  const [cityOptions, setCityOptions] = useState<{ name: string; count: number }[]>([]);

  // Modal State (Create or Edit)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingInstitution, setEditingInstitution] = useState<Institution | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Import CSV
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importUpdate, setImportUpdate] = useState(false);
  const [importDryRun, setImportDryRun] = useState(false);
  const [importForce, setImportForce] = useState(false);
  const [importBusy, setImportBusy] = useState(false);
  const [importReport, setImportReport] = useState<{
    message: string;
    dryRun: boolean;
    report: {
      created: number;
      updated: number;
      skipped: number;
      similar: number;
      total: number;
      errors: { line: number; message: string }[];
      warnings: { line: number; message: string; candidates: string[] }[];
    };
  } | null>(null);

  // Form State
  const [formName, setFormName] = useState("");
  const [formCountry, setFormCountry] = useState("TG");
  const [formCity, setFormCity] = useState("Lomé");
  const [formCustomCity, setFormCustomCity] = useState("");
  const [formCategoryId, setFormCategoryId] = useState("");
  const [formType, setFormType] = useState("UNIVERSITE_PUBLIQUE");
  const [formMotto, setFormMotto] = useState("");
  const [formFoundedYear, setFormFoundedYear] = useState("");
  const [formAccreditations, setFormAccreditations] = useState("");
  const [formCampusList, setFormCampusList] = useState("");
  const [formFaculties, setFormFaculties] = useState("");
  const [formDomains, setFormDomains] = useState("");
  const [formPrograms, setFormPrograms] = useState("");
  const [formFacebook, setFormFacebook] = useState("");
  const [formLinkedin, setFormLinkedin] = useState("");
  const [formTwitter, setFormTwitter] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formLongDescription, setFormLongDescription] = useState("");
  const [formAddress, setFormAddress] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formWebsite, setFormWebsite] = useState("");
  const [formLogo, setFormLogo] = useState<string | null>(null);
  const [formCover, setFormCover] = useState<string | null>(null);
  const [formVerificationStatus, setFormVerificationStatus] = useState("VERIFIED");
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  const logoFileRef = useRef<HTMLInputElement>(null);
  const coverFileRef = useRef<HTMLInputElement>(null);

  const fetchInstitutions = async (term?: string, targetPage = 1) => {
    try {
      const params = new URLSearchParams();

      if (term?.trim()) params.set("q", term.trim());
      if (selectedContinent !== "ALL") params.set("continent", selectedContinent);
      if (selectedCountry !== "ALL") params.set("country", selectedCountry);
      if (selectedCity !== "ALL") params.set("city", selectedCity);
      params.set("page", String(targetPage));
      params.set("per_page", "50");

      const res = await fetch(`/api/admin/institutions?${params.toString()}`);
      const data = await res.json();

      setInstitutions(data.institutions || []);
      setCategories(data.categories || []);
      setStats(data.stats ?? { total: 0, countries: 0, cities: 0, verified: 0 });
      setTotalCount(data.total ?? 0);
      setLastPage(data.lastPage ?? 1);
    } catch {
      toast.error("Erreur de chargement des établissements");
    } finally {
      setLoading(false);
    }
  };

  // Search, country, city and page are all applied by the server: the catalogue
  // holds 32k+ rows, so filtering a truncated list would be misleading.
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchInstitutions(search, page);
    }, 300);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, selectedContinent, selectedCountry, selectedCity, page]);

  // Platform-wide country counts (for the quick chips).
  const loadFacets = async () => {
    try {
      const res = await fetch("/api/institutions/facets");
      const data = await res.json();

      setCountryOptions(data.countries ?? []);
      setContinentOptions(data.continents ?? []);
    } catch {
      setCountryOptions([]);
      setContinentOptions([]);
    }
  };

  useEffect(() => {
    loadFacets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cities of the selected scope (country first, then continent). Only cities
  // that actually have institutions are returned, with their real count.
  useEffect(() => {
    const scope = new URLSearchParams();

    if (selectedCountry !== "ALL") scope.set("country", selectedCountry);
    else if (selectedContinent !== "ALL") scope.set("continent", selectedContinent);

    if ([...scope.keys()].length === 0) {
      setCityOptions([]);
      return;
    }

    fetch(`/api/institutions/cities?${scope.toString()}`)
      .then((res) => res.json())
      .then((data) => setCityOptions(data.cities ?? []))
      .catch(() => setCityOptions([]));
  }, [selectedCountry, selectedContinent]);

  // Open creation modal
  const handleOpenCreateModal = (presetCountry?: string, presetCity?: string) => {
    setEditingInstitution(null);
    setFormName("");
    const targetCountry = presetCountry && presetCountry !== "ALL" ? presetCountry : "TG";
    setFormCountry(targetCountry);
    const standardCities = getCitiesForCountry(targetCountry);
    if (presetCity && presetCity !== "ALL") {
      setFormCity(presetCity);
      setFormCustomCity("");
    } else {
      setFormCity(standardCities[0] || "");
      setFormCustomCity("");
    }
    setFormCategoryId(categories[0]?.id || "");
    setFormType("UNIVERSITE_PUBLIQUE");
    setFormMotto("");
    setFormFoundedYear("");
    setFormAccreditations("");
    setFormCampusList("");
    setFormFaculties("");
    setFormDomains("");
    setFormPrograms("");
    setFormFacebook("");
    setFormLinkedin("");
    setFormTwitter("");
    setFormDescription("");
    setFormLongDescription("");
    setFormAddress("");
    setFormPhone("");
    setFormEmail("");
    setFormWebsite("");
    setFormLogo(null);
    setFormCover(null);
    setFormVerificationStatus("VERIFIED");
    setIsModalOpen(true);
  };

  // Open edit modal
  const handleOpenEditModal = (inst: Institution) => {
    setEditingInstitution(inst);
    setFormName(inst.name);
    setFormCountry(inst.country || "TG");
    const standardCities = getCitiesForCountry(inst.country || "TG");
    if (inst.city && standardCities.includes(inst.city)) {
      setFormCity(inst.city);
      setFormCustomCity("");
    } else if (inst.city) {
      setFormCity("__CUSTOM__");
      setFormCustomCity(inst.city);
    } else {
      setFormCity(standardCities[0] || "");
      setFormCustomCity("");
    }
    setFormCategoryId(inst.categoryId || "");
    setFormType(inst.type || "UNIVERSITE_PUBLIQUE");
    setFormMotto(inst.motto || "");
    setFormFoundedYear(inst.foundedYear ? String(inst.foundedYear) : "");
    setFormAccreditations(inst.accreditations || "");
    setFormCampusList(inst.campusList || "");
    setFormFaculties(inst.faculties || "");
    let doms = "";
    if (inst.domains) {
      try {
        const parsed = JSON.parse(inst.domains);
        doms = Array.isArray(parsed) ? parsed.join(", ") : inst.domains;
      } catch {
        doms = inst.domains;
      }
    }
    setFormDomains(doms);

    let progs = "";
    if (inst.programs) {
      try {
        const parsed = JSON.parse(inst.programs);
        progs = Array.isArray(parsed) ? parsed.join(", ") : inst.programs;
      } catch {
        progs = inst.programs;
      }
    }
    setFormPrograms(progs);
    let sLinks: any = {};
    if (inst.socialLinks) {
      try {
        sLinks = JSON.parse(inst.socialLinks);
      } catch {}
    }
    setFormFacebook(sLinks.facebook || "");
    setFormLinkedin(sLinks.linkedin || "");
    setFormTwitter(sLinks.twitter || "");
    setFormDescription(inst.description || "");
    setFormLongDescription(inst.longDescription || "");
    setFormAddress(inst.address || "");
    setFormPhone(inst.phone || "");
    setFormEmail(inst.email || "");
    setFormWebsite(inst.website || "");
    setFormLogo(inst.logo || null);
    setFormCover(inst.coverImage || null);
    setFormVerificationStatus(inst.verificationStatus || "VERIFIED");
    setIsModalOpen(true);
  };

  // Handle image upload
  const handleFileUpload = async (file: File, type: "logo" | "cover") => {
    if (type === "logo") setUploadingLogo(true);
    else setUploadingCover(true);

    const formData = new FormData();
    formData.append("files", file);

    try {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Échec du téléversement");

      const uploadedUrl = data.files[0].url;
      if (type === "logo") setFormLogo(uploadedUrl);
      else setFormCover(uploadedUrl);

      toast.success(`${type === "logo" ? "Logo" : "Bannière"} téléversé(e) avec succès`);
    } catch (err: any) {
      toast.error(err.message || "Erreur de téléversement");
    } finally {
      if (type === "logo") setUploadingLogo(false);
      else setUploadingCover(false);
    }
  };

  // Submit modal (Create or Update)
  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      toast.error("Veuillez saisir le nom de l'établissement");
      return;
    }

    const effectiveCity = formCity === "__CUSTOM__" ? formCustomCity.trim() : formCity;

    setSubmitting(true);
    try {
      const payload = {
        name: formName.trim(),
        country: formCountry,
        city: effectiveCity || null,
        categoryId: formCategoryId || null,
        type: formType || null,
        motto: formMotto.trim() || null,
        foundedYear: formFoundedYear ? parseInt(formFoundedYear, 10) : null,
        accreditations: formAccreditations.trim() || null,
        campusList: formCampusList.trim() || null,
        faculties: formFaculties.trim() || null,
        domains: formDomains.trim()
          ? JSON.stringify(
              formDomains
                .split(/[\n,]+/)
                .map((s) => s.trim())
                .filter(Boolean)
            )
          : null,
        programs: formPrograms.trim()
          ? JSON.stringify(
              formPrograms
                .split(/[\n,]+/)
                .map((s) => s.trim())
                .filter(Boolean)
            )
          : null,
        socialLinks: JSON.stringify({
          facebook: formFacebook.trim() || undefined,
          linkedin: formLinkedin.trim() || undefined,
          twitter: formTwitter.trim() || undefined,
        }),
        description: formDescription.trim() || null,
        longDescription: formLongDescription.trim() || null,
        address: formAddress.trim() || null,
        phone: formPhone.trim() || null,
        email: formEmail.trim() || null,
        website: formWebsite.trim() || null,
        logo: formLogo,
        coverImage: formCover,
        verificationStatus: formVerificationStatus,
      };

      if (editingInstitution) {
        // PATCH
        const res = await fetch("/api/admin/institutions", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: editingInstitution.id, ...payload }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Erreur lors de la modification");

        toast.success(`Établissement "${data.institution.name}" mis à jour !`);
      } else {
        // POST
        const res = await fetch("/api/admin/institutions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Erreur lors de la création");

        toast.success(`Établissement "${data.institution.name}" ajouté à l'annuaire !`);
      }

      setIsModalOpen(false);
      fetchInstitutions();
    } catch (err: any) {
      toast.error(err.message || "Une erreur est survenue");
    } finally {
      setSubmitting(false);
    }
  };

  // Status toggle
  const updateStatus = async (id: string, verificationStatus: string) => {
    try {
      const res = await fetch("/api/admin/institutions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, verificationStatus }),
      });
      if (!res.ok) throw new Error("Erreur");
      toast.success(`Statut mis à jour : ${VERIFICATION_STATUS_LABELS[verificationStatus] || verificationStatus}`);
      fetchInstitutions();
    } catch {
      toast.error("Impossible de modifier le statut");
    }
  };

  // Delete institution
  const handleDeleteInstitution = async (inst: Institution) => {
    if (!confirm(`Voulez-vous vraiment supprimer ou désactiver "${inst.name}" de l'annuaire ?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/institutions?id=${inst.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur de suppression");

      toast.success(data.message || "Établissement retiré de l'annuaire");
      fetchInstitutions();
    } catch (err: any) {
      toast.error(err.message || "Erreur");
    }
  };

  // ── Import CSV ────────────────────────────────────────────────────────────

  const downloadImportTemplate = () => {
    const rows = [
      [
        "name",
        "acronym",
        "country",
        "countryName",
        "city",
        "type",
        "website",
        "foundedYear",
        "description",
        "longDescription",
        "address",
        "phone",
        "email",
      ],
      [
        "Université de Lomé",
        "UL",
        "TG",
        "Togo",
        "Lomé",
        "UNIVERSITE_PUBLIQUE",
        "https://univ-lome.tg",
        "1970",
        "Première université publique du Togo.",
        "",
        "Boulevard Eyadéma, Lomé",
        "+228 22 25 30 00",
        "contact@univ-lome.tg",
      ],
      [
        "Institut Supérieur de Technologie",
        "IST",
        "TG",
        "Togo",
        "Lomé",
        "INSTITUT_SUPERIEUR",
        "",
        "",
        "Institut spécialisé dans les formations industrielles et technologiques.",
        "",
        "",
        "",
        "",
      ],
    ];

    const csv = rows
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(";"))
      .join("\r\n");

    // BOM so Excel opens the file in UTF-8 (accents preserved).
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "modele-etablissements.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const submitImport = async () => {
    if (!importFile) {
      toast.error("Sélectionnez d'abord un fichier CSV.");
      return;
    }

    setImportBusy(true);
    setImportReport(null);

    try {
      const form = new FormData();
      form.append("file", importFile);
      if (importUpdate) form.append("update_existing", "1");
      if (importDryRun) form.append("dry_run", "1");
      if (importForce) form.append("force_similar", "1");

      const res = await fetch("/api/admin/institutions/import", { method: "POST", body: form });
      const data = await res.json();

      if (!res.ok) {
        toast.error(data.message || "Import refusé.");
        return;
      }

      setImportReport(data);
      toast.success(data.message);

      if (!importDryRun) {
        fetchInstitutions(search, page);
        loadFacets();
      }
    } catch {
      toast.error("Erreur pendant l'import.");
    } finally {
      setImportBusy(false);
    }
  };

  // The server already applied search, country, city and pagination.
  const filtered = institutions;

  return (
    <div className="space-y-6">
      {/* Hidden file inputs */}
      <input
        ref={logoFileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.[0]) handleFileUpload(e.target.files[0], "logo");
        }}
      />
      <input
        ref={coverFileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.[0]) handleFileUpload(e.target.files[0], "cover");
        }}
      />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold mb-1 border border-blue-200">
            <Globe size={13} />
            <span>Gestion Territoriale • Pays &amp; Villes</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <School size={26} className="text-[#202A8D]" />
            Paramétrage des Universités &amp; Annuaire
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Configurez les universités, grandes écoles et instituts par pays et par ville pour enrichir automatiquement l&apos;annuaire public.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/etablissements" target="_blank">
            <Button variant="outline" size="sm" className="gap-1.5 text-xs">
              <ExternalLink size={14} />
              Voir l&apos;annuaire public
            </Button>
          </Link>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 text-xs"
            onClick={() => {
              setImportReport(null);
              setImportFile(null);
              setIsImportOpen(true);
            }}
          >
            <Upload size={14} />
            Importer un fichier
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => handleOpenCreateModal(selectedCountry, selectedCity)}
            className="gap-2 shadow-xs"
          >
            <Plus size={16} />
            Ajouter un établissement
          </Button>
        </div>
      </div>

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <p className="text-xs text-slate-500 font-medium">Total Établissements</p>
          <p className="text-2xl font-black text-slate-900 mt-1">
            {stats.total.toLocaleString("fr-FR")}
          </p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <p className="text-xs text-slate-500 font-medium">Pays &amp; territoires</p>
          <p className="text-2xl font-black text-blue-700 mt-1">
            {stats.countries.toLocaleString("fr-FR")}
          </p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <p className="text-xs text-slate-500 font-medium">Villes Actives</p>
          <p className="text-2xl font-black text-emerald-700 mt-1">
            {stats.cities.toLocaleString("fr-FR")}
          </p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <p className="text-xs text-slate-500 font-medium">Officiels / Vérifiés</p>
          <p className="text-2xl font-black text-indigo-700 mt-1">
            {stats.verified.toLocaleString("fr-FR")}
          </p>
        </div>
      </div>

      {/* FILTER CONTROL PANEL: PAYS & VILLES */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
        {/* Row 1: Search and Country Selector */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="w-full md:w-80">
            <Input
              placeholder="Rechercher nom, ville, type..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              leftIcon={<Search size={16} />}
            />
          </div>

          <div className="text-xs text-slate-500">
            Affichage de <strong className="text-slate-900">{institutions.length}</strong> sur{" "}
            <strong className="text-slate-900">{totalCount.toLocaleString("fr-FR")}</strong>{" "}
            établissement(s)
          </div>
        </div>

        {/* Continent : restreint la liste des pays et les résultats */}
        <div className="space-y-2 pb-1">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
            <Globe size={13} className="text-violet-600" />
            Filtrer par continent
          </label>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => {
                setSelectedContinent("ALL");
                setSelectedCountry("ALL");
                setSelectedCity("ALL");
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                selectedContinent === "ALL"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Tous les continents
            </button>
            {continentOptions.map((continent) => (
              <button
                key={continent.code}
                type="button"
                onClick={() => {
                  setSelectedContinent(continent.code);
                  setSelectedCountry("ALL");
                  setSelectedCity("ALL");
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  selectedContinent === continent.code
                    ? "bg-violet-600 text-white shadow-xs"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {continent.name ?? continent.code}
                <span className="ml-1.5 text-[10px] opacity-70">
                  {continent.count.toLocaleString("fr-FR")}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Row 2: Country Tabs & Full World Selector */}
        <div className="space-y-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <Globe size={13} className="text-blue-600" />
              1. Sélectionner un pays du monde
            </label>

            {/* World country selector dropdown with live typing filter */}
            <div className="w-full sm:w-72">
              <SearchableCountrySelect
                value={selectedCountry}
                onChange={(code) => {
                  setSelectedCountry(code || "ALL");
                  setSelectedCity("ALL");
                  setPage(1);
                }}
                allowAll={true}
                allLabel={
                  selectedContinent === "ALL"
                    ? `Tous les pays et territoires (${countryOptions.length || 194})`
                    : `Pays de ce continent (${countryOptions.filter((c) => c.continent === selectedContinent).length})`
                }
                countries={
                  selectedContinent === "ALL"
                    ? undefined
                    : countryOptions
                        .filter((c) => c.continent === selectedContinent)
                        .map((c) => ({ code: c.code, name: getCountry(c.code)?.name ?? c.name ?? c.code }))
                }
                extraCountries={countryOptions
                  .filter((c) => !getCountry(c.code))
                  .map((c) => ({ code: c.code, name: c.name ?? c.code }))}
              />
            </div>
          </div>

          {/* Quick country chips for countries present in DB + main hubs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin">
            <button
              type="button"
              onClick={() => {
                setSelectedCountry("ALL");
                setSelectedCity("ALL");
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                selectedCountry === "ALL"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              🌍 Tous les pays ({stats.total.toLocaleString("fr-FR")})
            </button>
            {countryOptions
              .filter((c) => selectedContinent === "ALL" || c.continent === selectedContinent)
              .map((c) => {
              const count = c.count;
              // French name from the local reference, registry name for territories.
              const label = getCountry(c.code)?.name ?? c.name ?? c.code;

              return (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => {
                    setSelectedCountry(c.code);
                    setSelectedCity("ALL");
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition-all cursor-pointer ${
                    selectedCountry === c.code
                      ? "bg-blue-600 text-white shadow-xs"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  <CountryFlag code={c.code} className="w-[16px] h-[12px]" />
                  <span>{label}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                      selectedCountry === c.code
                        ? "bg-white/20 text-white"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Row 3: City Chips for selected country */}
        <div className="pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between mb-2">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <MapPin size={13} className="text-emerald-600" />
              2. Filtrer par ville{" "}
              {selectedCountry !== "ALL" && (
                <>
                  (<CountryFlag code={selectedCountry} className="w-[14px] h-[10px] align-[-1px]" />{" "}
                  {getCountryName(selectedCountry)})
                </>
              )}
            </label>

            {selectedCountry !== "ALL" && (
              <button
                type="button"
                onClick={() => handleOpenCreateModal(selectedCountry, selectedCity)}
                className="text-[11px] font-bold text-blue-600 hover:underline flex items-center gap-1"
              >
                <Plus size={12} /> Ajouter dans ce pays
              </button>
            )}
          </div>

          {/* Sélection d'une ville : même composant que pour les pays */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
            <p className="text-[11px] text-slate-500">
              {cityOptions.length === 0
                ? "Choisissez un continent ou un pays pour lister ses villes."
                : `${cityOptions.length.toLocaleString("fr-FR")} ville(s) avec au moins un établissement`}
            </p>
            <div className="w-full sm:w-72">
              <SearchableCitySelect
                value={selectedCity === "ALL" ? null : selectedCity}
                onChange={(city) => {
                  setSelectedCity(city ?? "ALL");
                  setPage(1);
                }}
                cities={cityOptions}
                allLabel="Toutes les villes"
              />
            </div>
          </div>

          {/* Chips villes : défilement horizontal, effectifs réels */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-thin">
            <button
              type="button"
              onClick={() => {
                setSelectedCity("ALL");
                setPage(1);
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                selectedCity === "ALL"
                  ? "bg-emerald-700 text-white shadow-2xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Toutes les villes
            </button>
            {cityOptions.map((city) => (
              <button
                key={city.name}
                type="button"
                onClick={() => {
                  setSelectedCity(selectedCity === city.name ? "ALL" : city.name);
                  setPage(1);
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 whitespace-nowrap transition-all cursor-pointer ${
                  selectedCity === city.name
                    ? "bg-emerald-600 text-white shadow-2xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                <span>{city.name}</span>
                <span
                  className={`text-[10px] px-1 rounded-full font-bold ${
                    selectedCity === city.name ? "bg-white/20 text-white" : "bg-slate-200 text-slate-600"
                  }`}
                >
                  {city.count.toLocaleString("fr-FR")}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* INSTITUTIONS LIST TABLE */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">
              <tr>
                <th className="px-6 py-4">Établissement</th>
                <th className="px-4 py-4">Pays &amp; Ville</th>
                <th className="px-4 py-4">Catégorie</th>
                <th className="px-4 py-4">Abonnés</th>
                <th className="px-4 py-4">Clubs</th>
                <th className="px-4 py-4">Statut</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-xs text-slate-500">
                    <School size={36} className="mx-auto text-slate-300 mb-2" />
                    Aucun établissement trouvé pour ces filtres.
                    <div className="mt-3">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleOpenCreateModal(selectedCountry, selectedCity)}
                        className="gap-1.5 text-xs"
                      >
                        <Plus size={13} />
                        Ajouter un établissement ici
                      </Button>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((inst) => {
                  const countryName = getCountryName(inst.country);

                  return (
                    <tr key={inst.id} className="hover:bg-[#F8FAFC]/50 transition-colors">
                      {/* Name & Logo */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <Avatar
                            src={inst.logo}
                            firstName={inst.name}
                            size="md"
                            className="shrink-0 border border-slate-200 shadow-2xs"
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 dark:text-slate-100 text-sm truncate max-w-xs">
                              {inst.name}
                            </p>
                            {inst.description && (
                              <p className="text-[11px] text-slate-500 line-clamp-1 max-w-sm">
                                {inst.description}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Country & City */}
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                          <CountryFlag code={inst.country} className="w-[18px] h-[13px]" />
                          <span>{countryName}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <MapPin size={11} className="text-slate-400" />
                          {inst.city || "Non spécifiée"}
                        </p>
                      </td>

                      {/* Category */}
                      <td className="px-4 py-4">
                        <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                          {inst.category?.name || "Enseignement Supérieur"}
                        </span>
                      </td>

                      {/* Subscribers */}
                      <td className="px-4 py-4 text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {inst._count?.subscriptions || inst.subscriberCount || 0}
                      </td>

                      {/* Clubs */}
                      <td className="px-4 py-4 text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {inst._count?.clubs || 0}
                      </td>

                      {/* Verification Status */}
                      <td className="px-4 py-4">
                        <Badge
                          variant={
                            inst.verificationStatus === "VERIFIED"
                              ? "verified"
                              : inst.verificationStatus === "SUSPENDED"
                              ? "suspended"
                              : "unverified"
                          }
                        >
                          {VERIFICATION_STATUS_LABELS[inst.verificationStatus] ||
                            inst.verificationStatus}
                        </Badge>
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link href={`/etablissements/${inst.slug}`} target="_blank">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-slate-600 hover:text-blue-600 h-8 px-2"
                              title="Voir la fiche publique"
                            >
                              <Eye size={15} />
                            </Button>
                          </Link>

                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenEditModal(inst)}
                            className="text-slate-600 hover:text-indigo-600 h-8 px-2"
                            title="Modifier les informations"
                          >
                            <Edit size={15} />
                          </Button>

                          {inst.verificationStatus !== "VERIFIED" ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => updateStatus(inst.id, "VERIFIED")}
                              className="text-xs text-[#22C55E] hover:bg-[#DCFCE7] h-8 px-2"
                              title="Certifier officiel"
                            >
                              <ShieldCheck size={16} />
                            </Button>
                          ) : (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => updateStatus(inst.id, "UNVERIFIED")}
                              className="text-xs text-amber-600 hover:bg-amber-50 h-8 px-2"
                              title="Rétrograder le statut"
                            >
                              <PauseCircle size={16} />
                            </Button>
                          )}

                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteInstitution(inst)}
                            className="text-slate-400 hover:text-rose-600 h-8 px-2"
                            title="Supprimer / Désactiver"
                          >
                            <Trash2 size={15} />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination serveur : la liste n'est plus plafonnée à 300 lignes. */}
        {lastPage > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-slate-200 bg-slate-50/60">
            <p className="text-xs text-slate-500">
              Page <strong className="text-slate-900">{page}</strong> sur{" "}
              <strong className="text-slate-900">{lastPage}</strong> ·{" "}
              {totalCount.toLocaleString("fr-FR")} résultat(s)
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Précédent
              </button>
              <button
                type="button"
                disabled={page >= lastPage || loading}
                onClick={() => setPage((current) => Math.min(lastPage, current + 1))}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Suivant
              </button>
            </div>
          </div>
        )}
      </div>

      {/* MODAL AJOUT / MODIFICATION D'ÉTABLISSEMENT */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="sticky top-0 bg-white z-10 px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <School size={18} className="text-blue-700" />
                  {editingInstitution ? "Modifier l'établissement" : "Ajouter un établissement à l'annuaire"}
                </h3>
                <p className="text-xs text-slate-500">
                  {editingInstitution
                    ? "Ajustez les informations, la localisation et le visuel."
                    : "L'établissement sera automatiquement indexé dans l'annuaire et la recherche."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmitForm} className="p-6 space-y-4">
              {/* Name */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nom officiel de l&apos;établissement *
                </label>
                <Input
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Ex: Université de Lomé, ESGIS, Université d'Abomey-Calavi..."
                  required
                />
              </div>

              {/* Country & City Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Country with live typing search */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Pays *
                  </label>
                  <SearchableCountrySelect
                    value={formCountry}
                    onChange={(newCountry) => {
                      if (!newCountry) return;
                      setFormCountry(newCountry);
                      const standardCities = getCitiesForCountry(newCountry);
                      setFormCity(standardCities[0] || "");
                      setFormCustomCity("");
                    }}
                    allowAll={false}
                    placeholder="Tapez pour chercher le pays..."
                  />
                </div>

                {/* City */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Ville *
                  </label>
                  <select
                    value={formCity}
                    onChange={(e) => setFormCity(e.target.value)}
                    className="w-full text-xs font-medium px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {getCitiesForCountry(formCountry).map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                    <option value="__CUSTOM__">+ Autre ville...</option>
                  </select>

                  {formCity === "__CUSTOM__" && (
                    <div className="mt-2">
                      <Input
                        placeholder="Saisissez le nom de la ville..."
                        value={formCustomCity}
                        onChange={(e) => setFormCustomCity(e.target.value)}
                        required
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Category & Verification Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Category */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Catégorie d&apos;établissement
                  </label>
                  <select
                    value={formCategoryId}
                    onChange={(e) => setFormCategoryId(e.target.value)}
                    className="w-full text-xs font-medium px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Sélectionner une catégorie...</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Verification Status */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Statut de certification
                  </label>
                  <select
                    value={formVerificationStatus}
                    onChange={(e) => setFormVerificationStatus(e.target.value)}
                    className="w-full text-xs font-medium px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="VERIFIED">Vérifié officiel (Badge vérifié)</option>
                    <option value="CLAIMED">Revendiqué par l&apos;école</option>
                    <option value="UNVERIFIED">Non vérifié (En cours)</option>
                    <option value="SUSPENDED">Suspendu</option>
                  </select>
                </div>
              </div>

              {/* Type d'établissement, Fondation & Devise */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Statut / Type
                  </label>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value)}
                    className="w-full text-xs font-medium px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="UNIVERSITE_PUBLIQUE">Université Publique</option>
                    <option value="UNIVERSITE_PRIVEE">Université Privée</option>
                    <option value="GRANDE_ECOLE">Grande École</option>
                    <option value="INSTITUT_SUPERIEUR">Institut Supérieur</option>
                    <option value="CENTRE_FORMATION">Centre de Formation</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Année de fondation
                  </label>
                  <Input
                    type="number"
                    placeholder="Ex: 1970"
                    value={formFoundedYear}
                    onChange={(e) => setFormFoundedYear(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Devise officielle
                  </label>
                  <Input
                    placeholder="Ex: Savoir - Éthique - Progrès"
                    value={formMotto}
                    onChange={(e) => setFormMotto(e.target.value)}
                  />
                </div>
              </div>

              {/* Accréditations & Campus */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Accréditations &amp; Reconnaissances
                  </label>
                  <Input
                    placeholder="Ex: CAMES, ANAQ-SUP, Ministère..."
                    value={formAccreditations}
                    onChange={(e) => setFormAccreditations(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Campus &amp; Annexes
                  </label>
                  <Input
                    placeholder="Ex: Campus Nord, Campus Sud, Antenne de Kara..."
                    value={formCampusList}
                    onChange={(e) => setFormCampusList(e.target.value)}
                  />
                </div>
              </div>

              {/* Facultés, Écoles et Départements */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Facultés, Écoles et Départements (séparés par virgules ou retours à la ligne)
                </label>
                <Textarea
                  value={formFaculties}
                  onChange={(e) => setFormFaculties(e.target.value)}
                  placeholder="Ex: FASEG (Économie & Gestion), FDS (Sciences), FLLA (Lettres), ENSI (Ingénieurs), FSS (Santé), ESTBA..."
                  rows={2}
                />
              </div>

              {/* Domaines d'études & Formations / Diplômes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Domaines d&apos;études (séparés par des virgules)
                  </label>
                  <Textarea
                    value={formDomains}
                    onChange={(e) => setFormDomains(e.target.value)}
                    placeholder="Ex: Sciences & Technologies, Droit & Sciences Politiques, Médecine, Informatique & IA..."
                    rows={2}
                  />
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    Utilisé pour les filtres thématiques de l&apos;annuaire public.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Formations &amp; Diplômes proposés (séparés par des virgules)
                  </label>
                  <Textarea
                    value={formPrograms}
                    onChange={(e) => setFormPrograms(e.target.value)}
                    placeholder="Ex: BTS Électrotechnique, Licence Génie Logiciel, Master IA, Doctorat en Sciences..."
                    rows={2}
                  />
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    Mentionnez le cycle (BTS, Licence, Master, Ingénieur, Doctorat) et la filière.
                  </p>
                </div>
              </div>

              {/* Logo & Banner Preview */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Logo de l&apos;établissement
                  </label>
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                      {formLogo ? (
                        <img src={formLogo} alt="Logo" className="w-full h-full object-cover" />
                      ) : (
                        <School size={20} className="text-slate-400" />
                      )}
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      loading={uploadingLogo}
                      onClick={() => logoFileRef.current?.click()}
                      className="text-xs gap-1.5"
                    >
                      <Camera size={13} />
                      Téléverser
                    </Button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Bannière / Couverture
                  </label>
                  <div className="flex items-center gap-3">
                    <div className="w-24 h-14 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                      {formCover ? (
                        <img src={formCover} alt="Cover" className="w-full h-full object-cover" />
                      ) : (
                        <Building size={20} className="text-slate-400" />
                      )}
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      loading={uploadingCover}
                      onClick={() => coverFileRef.current?.click()}
                      className="text-xs gap-1.5"
                    >
                      <Camera size={13} />
                      Téléverser
                    </Button>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Description courte
                </label>
                <Textarea
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Brève présentation pour la carte de l'annuaire..."
                  rows={2}
                />
              </div>

              {/* Long Description */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Description détaillée (Présentation, facultés, filières...)
                </label>
                <Textarea
                  value={formLongDescription}
                  onChange={(e) => setFormLongDescription(e.target.value)}
                  placeholder="Historique, domaines de formation, diplômes délivrés..."
                  rows={3}
                />
              </div>

              {/* Contact Grid */}
              <div className="pt-2 border-t border-slate-100 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Coordonnées &amp; Contact
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    label="Adresse physique"
                    placeholder="Ex: Bd Eyadéma, Campus Nord"
                    value={formAddress}
                    onChange={(e) => setFormAddress(e.target.value)}
                  />
                  <Input
                    label="Téléphone"
                    placeholder="+228 22 25 00 00"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                  />
                  <Input
                    label="Email officiel"
                    type="email"
                    placeholder="contact@univ-lome.tg"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                  />
                  <Input
                    label="Site web"
                    placeholder="https://univ-lome.tg"
                    value={formWebsite}
                    onChange={(e) => setFormWebsite(e.target.value)}
                  />
                </div>

                {/* Réseaux Sociaux */}
                <div className="pt-2 border-t border-slate-100">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                    Réseaux Sociaux Officiels
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <Input
                      label="Page Facebook"
                      placeholder="https://facebook.com/..."
                      value={formFacebook}
                      onChange={(e) => setFormFacebook(e.target.value)}
                    />
                    <Input
                      label="Page LinkedIn"
                      placeholder="https://linkedin.com/school/..."
                      value={formLinkedin}
                      onChange={(e) => setFormLinkedin(e.target.value)}
                    />
                    <Input
                      label="Compte X / Twitter"
                      placeholder="https://x.com/..."
                      value={formTwitter}
                      onChange={(e) => setFormTwitter(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsModalOpen(false)}
                >
                  Annuler
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  loading={submitting}
                  className="gap-2"
                >
                  <CheckCircle2 size={16} />
                  {editingInstitution ? "Enregistrer les modifications" : "Intégrer à l'annuaire"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL IMPORT CSV */}
      {isImportOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-xl w-full my-8">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <FileSpreadsheet size={18} className="text-blue-700" />
                Importer des établissements
              </h3>
              <button
                type="button"
                onClick={() => setIsImportOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed">
                Une ligne par établissement, première ligne = en-têtes. Colonnes reconnues, en
                français ou en anglais :{" "}
                <strong>name</strong> (obligatoire), <strong>acronym</strong>,{" "}
                <strong>country</strong> (code ISO à 2 lettres, ex. TG), <strong>countryName</strong>,{" "}
                <strong>city</strong>, <strong>type</strong>, <strong>website</strong>,{" "}
                <strong>foundedYear</strong>, <strong>description</strong>, <strong>address</strong>,{" "}
                <strong>phone</strong>, <strong>email</strong>. Le séparateur « ; » ou « , » est
                détecté automatiquement.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={downloadImportTemplate}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 hover:underline cursor-pointer"
                >
                  <Download size={14} />
                  Télécharger le modèle CSV
                </button>

                <a
                  href="/exemples/etablissements-exemple.csv"
                  download
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:underline"
                >
                  <FileSpreadsheet size={14} />
                  Exemple simple (6 établissements)
                </a>

                <a
                  href="/exemples/etablissements-togo-2025-2026.csv"
                  download
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:underline"
                >
                  <FileSpreadsheet size={14} />
                  Liste officielle Togo 2025-2026 (95)
                </a>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Fichier CSV</label>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={(e) => setImportFile(e.target.files?.[0] ?? null)}
                  className="w-full text-xs text-slate-700 file:mr-3 file:px-3 file:py-2 file:rounded-lg file:border-0 file:bg-blue-50 file:text-blue-700 file:font-bold file:cursor-pointer border border-slate-200 rounded-xl p-2"
                />
                {importFile && (
                  <p className="text-[11px] text-slate-500 mt-1">
                    {importFile.name} · {Math.max(1, Math.round(importFile.size / 1024))} Ko
                  </p>
                )}
              </div>

              <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={importUpdate}
                  onChange={(e) => setImportUpdate(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300"
                />
                <span>
                  Mettre à jour les fiches déjà présentes (sinon elles sont ignorées). Seuls les
                  champs renseignés dans le fichier sont modifiés.
                </span>
              </label>

              <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={importForce}
                  onChange={(e) => setImportForce(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300"
                />
                <span>
                  Importer quand même les fiches ressemblant à une fiche existante (« Nom » vs
                  « Nom (SIGLE) »).
                </span>
              </label>

              <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={importDryRun}
                  onChange={(e) => setImportDryRun(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300"
                />
                <span>Simulation : analyser le fichier sans rien écrire en base.</span>
              </label>

              {importReport && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1.5 text-xs">
                  <p className="font-bold text-slate-900">
                    {importReport.dryRun ? "Simulation — " : ""}
                    {importReport.message}
                  </p>
                  <p className="text-slate-600">
                    {importReport.report.total} ligne(s) · créés{" "}
                    <strong>{importReport.report.created}</strong> · mis à jour{" "}
                    <strong>{importReport.report.updated}</strong> · ignorés{" "}
                    <strong>{importReport.report.skipped}</strong> · doublons probables{" "}
                    <strong>{importReport.report.similar}</strong>
                  </p>

                  {importReport.report.warnings.length > 0 && (
                    <div className="max-h-36 overflow-y-auto space-y-1 pt-1 border-t border-amber-200/70">
                      {importReport.report.warnings.slice(0, 20).map((warning) => (
                        <p key={warning.line} className="text-amber-700 flex items-start gap-1">
                          <AlertTriangle size={11} className="mt-0.5 shrink-0" />
                          Ligne {warning.line} : {warning.message}
                        </p>
                      ))}
                      {importReport.report.warnings.length > 20 && (
                        <p className="text-slate-500">
                          … et {importReport.report.warnings.length - 20} autre(s).
                        </p>
                      )}
                    </div>
                  )}

                  {importReport.report.errors.length > 0 && (
                    <div className="max-h-36 overflow-y-auto space-y-1 pt-1">
                      {importReport.report.errors.slice(0, 20).map((error) => (
                        <p key={error.line} className="text-rose-600 flex items-start gap-1">
                          <AlertTriangle size={11} className="mt-0.5 shrink-0" />
                          Ligne {error.line} : {error.message}
                        </p>
                      ))}
                      {importReport.report.errors.length > 20 && (
                        <p className="text-slate-500">
                          … et {importReport.report.errors.length - 20} autre(s).
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setIsImportOpen(false)}>
                Fermer
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={submitImport}
                disabled={importBusy || !importFile}
                className="gap-2"
              >
                <Upload size={14} />
                {importBusy ? "Import…" : importDryRun ? "Simuler" : "Importer"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
