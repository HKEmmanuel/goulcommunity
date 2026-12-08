"use client";

import { useEffect, useState, useMemo } from "react";
import {
  Users,
  UserPlus,
  Shield,
  ShieldAlert,
  UserX,
  UserCheck,
  Search,
  Building2,
  GraduationCap,
  Plus,
  Trash2,
  Key,
  Globe,
  MapPin,
  X,
  Check,
  RotateCcw,
  Sparkles,
  Eye,
  EyeOff,
  Phone,
  Crown,
  Award,
  FileText,
  Wallet,
  Share2,
  BadgeCheck,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import SearchableCountrySelect from "@/components/shared/SearchableCountrySelect";
import { getCountryName } from "@/lib/geo";
import CountryFlag from "@/components/shared/CountryFlag";
import {
  formatDate,
  ROLE_LABELS,
  SYSTEM_ROLE_LABELS,
  INSTITUTION_ROLES_HIERARCHY,
  CLUB_ROLES_HIERARCHY,
} from "@/lib/utils";
import { toast } from "sonner";

type SystemRoleType =
  | "USER"
  | "STUDENT"
  | "CLUB_LEADER"
  | "INSTITUTION_ADMIN"
  | "MODERATOR"
  | "SUPER_ADMIN";

interface UserPageRoleItem {
  id: string;
  roleId: string;
  pageType: "INSTITUTION" | "CLUB";
  institutionId?: string | null;
  clubId?: string | null;
  isActive: boolean;
  createdAt: string;
  role: { id: string; key: string; name: string };
  institution?: { id: string; name: string; slug: string; city?: string | null; country?: string | null } | null;
  club?: {
    id: string;
    name: string;
    slug: string;
    isOfficial: boolean;
    institutionId?: string | null;
    institution?: { id: string; name: string } | null;
  } | null;
}

interface UserItem {
  id: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  phone?: string | null;
  city?: string | null;
  country: string;
  systemRole: SystemRoleType;
  isActive: boolean;
  school?: string | null;
  studyDomain?: string | null;
  specialty?: string | null;
  degreeLevel?: string | null;
  academicYear?: string | null;
  educations?: string | null;
  skills?: string | null;
  experiences?: string | null;
  linkedinUrl?: string | null;
  githubUrl?: string | null;
  createdAt: string;
  _count?: { subscriptions: number; userPageRoles: number };
  userPageRoles?: UserPageRoleItem[];
}

interface InstitutionOption {
  id: string;
  name: string;
  slug: string;
  city?: string | null;
  country?: string | null;
  clubs?: {
    id: string;
    name: string;
    slug: string;
    isOfficial: boolean;
    category?: { name: string } | null;
  }[];
}

interface ClubOption {
  id: string;
  name: string;
  slug: string;
  isOfficial: boolean;
  institutionId?: string | null;
  country?: string | null;
  city?: string | null;
  institution?: { id: string; name: string } | null;
  category?: { name: string } | null;
}

interface PendingRoleAssignment {
  tempId: string;
  scopeType: "OFFICIAL_CLUB" | "INSTITUTION" | "CLUB";
  targetType: "INSTITUTION" | "CLUB";
  targetId: string;
  targetName: string;
  institutionName?: string;
  roleKey: string;
  roleName: string;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserItem[]>([]);
  const [institutions, setInstitutions] = useState<InstitutionOption[]>([]);
  const [allClubs, setAllClubs] = useState<ClubOption[]>([]);
  const [loading, setLoading] = useState(true);

  // Search & Filters
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  // Create Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Create Form State
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [country, setCountry] = useState("TG");
  const [city, setCity] = useState("");
  const [systemRole, setSystemRole] = useState<SystemRoleType>("USER");
  const [pendingRoles, setPendingRoles] = useState<PendingRoleAssignment[]>([]);

  // Optional Academic & Professional Profile State
  const [showAcademicSection, setShowAcademicSection] = useState(false);
  const [school, setSchool] = useState("");
  const [studyDomain, setStudyDomain] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [degreeLevel, setDegreeLevel] = useState("");
  const [academicYear, setAcademicYear] = useState("");
  const [skills, setSkills] = useState("");
  const [experiences, setExperiences] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [githubUrl, setGithubUrl] = useState("");

  // Sub-selector state inside Create Modal
  const [addRoleScope, setAddRoleScope] = useState<"OFFICIAL_CLUB" | "INSTITUTION" | "CLUB">("OFFICIAL_CLUB");
  const [selectedInstId, setSelectedInstId] = useState<string>("");
  const [selectedOfficialClubId, setSelectedOfficialClubId] = useState<string>("");
  const [selectedInstRoleKey, setSelectedInstRoleKey] = useState<string>("INSTITUTION_OWNER");
  const [selectedClubRoleKey, setSelectedClubRoleKey] = useState<string>("CLUB_PRESIDENT");
  const [selectedOrdinaryClubId, setSelectedOrdinaryClubId] = useState<string>("");

  // Manage Roles Modal on an Existing User
  const [userForRolesModal, setUserForRolesModal] = useState<UserItem | null>(null);
  const [modalRoleScope, setModalRoleScope] = useState<"OFFICIAL_CLUB" | "INSTITUTION" | "CLUB">("OFFICIAL_CLUB");
  const [modalInstId, setModalInstId] = useState<string>("");
  const [modalOfficialClubId, setModalOfficialClubId] = useState<string>("");
  const [modalInstRoleKey, setModalInstRoleKey] = useState<string>("INSTITUTION_OWNER");
  const [modalClubRoleKey, setModalClubRoleKey] = useState<string>("CLUB_PRESIDENT");
  const [modalOrdinaryClubId, setModalOrdinaryClubId] = useState<string>("");
  const [assigningRole, setAssigningRole] = useState(false);

  // Fetch all users and metadata
  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/users");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setUsers(data.users || []);
      setInstitutions(data.institutions || []);
      setAllClubs(data.allClubs || []);
    } catch (err: any) {
      toast.error(err.message || "Erreur de chargement des utilisateurs");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Auto-generate username from firstName & lastName
  const handleAutoUsername = () => {
    if (!firstName && !lastName) {
      toast.error("Renseignez d'abord le prénom ou le nom");
      return;
    }
    const cleanFn = firstName.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
    const cleanLn = lastName.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
    const randomSuffix = Math.floor(10 + Math.random() * 90);
    const candidate = `${cleanFn}_${cleanLn}${randomSuffix}`;
    setUsername(candidate);
    toast.success(`Nom d'utilisateur généré : @${candidate}`);
  };

  // Auto-generate a secure temporary password
  const handleGeneratePassword = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$";
    let gen = "Goul2026!";
    for (let i = 0; i < 4; i++) {
      gen += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setPassword(gen);
    setShowPassword(true);
    toast.success("Mot de passe temporaire généré !");
  };

  // Get official clubs for currently selected institution (in Create Modal)
  const officialClubsForSelectedInst = useMemo(() => {
    if (!selectedInstId) return [];
    const inst = institutions.find((i) => i.id === selectedInstId);
    return (inst?.clubs || []).filter((c) => c.isOfficial);
  }, [selectedInstId, institutions]);

  // Get official clubs for modal institution
  const officialClubsForModalInst = useMemo(() => {
    if (!modalInstId) return [];
    const inst = institutions.find((i) => i.id === modalInstId);
    return (inst?.clubs || []).filter((c) => c.isOfficial);
  }, [modalInstId, institutions]);

  // Add pending role to creation queue
  const handleAddPendingRole = () => {
    if (addRoleScope === "OFFICIAL_CLUB") {
      if (!selectedInstId) {
        toast.error("Veuillez sélectionner un établissement");
        return;
      }
      if (!selectedOfficialClubId) {
        toast.error("Veuillez sélectionner un club officiel de cet établissement");
        return;
      }
      const inst = institutions.find((i) => i.id === selectedInstId);
      const club = officialClubsForSelectedInst.find((c) => c.id === selectedOfficialClubId);
      if (!club) return;

      if (pendingRoles.some((p) => p.targetType === "CLUB" && p.targetId === club.id)) {
        toast.error("Ce club est déjà présent dans la liste des affectations");
        return;
      }

      setPendingRoles((prev) => [
        ...prev,
        {
          tempId: Math.random().toString(),
          scopeType: "OFFICIAL_CLUB",
          targetType: "CLUB",
          targetId: club.id,
          targetName: club.name,
          institutionName: inst?.name,
          roleKey: selectedClubRoleKey,
          roleName: ROLE_LABELS[selectedClubRoleKey] || selectedClubRoleKey,
        },
      ]);
      setSelectedOfficialClubId("");
      toast.success(`Rôle ajouté : ${ROLE_LABELS[selectedClubRoleKey]} pour ${club.name}`);
    } else if (addRoleScope === "INSTITUTION") {
      if (!selectedInstId) {
        toast.error("Veuillez sélectionner un établissement");
        return;
      }
      const inst = institutions.find((i) => i.id === selectedInstId);
      if (!inst) return;

      if (pendingRoles.some((p) => p.targetType === "INSTITUTION" && p.targetId === inst.id)) {
        toast.error("Cet établissement est déjà présent dans la liste");
        return;
      }

      setPendingRoles((prev) => [
        ...prev,
        {
          tempId: Math.random().toString(),
          scopeType: "INSTITUTION",
          targetType: "INSTITUTION",
          targetId: inst.id,
          targetName: inst.name,
          roleKey: selectedInstRoleKey,
          roleName: ROLE_LABELS[selectedInstRoleKey] || selectedInstRoleKey,
        },
      ]);
      toast.success(`Rôle ajouté : ${ROLE_LABELS[selectedInstRoleKey]} (${inst.name})`);
    } else {
      // CLUB ORDINAIRE
      if (!selectedOrdinaryClubId) {
        toast.error("Veuillez sélectionner un club");
        return;
      }
      const club = allClubs.find((c) => c.id === selectedOrdinaryClubId);
      if (!club) return;

      if (pendingRoles.some((p) => p.targetType === "CLUB" && p.targetId === club.id)) {
        toast.error("Ce club est déjà présent dans la liste");
        return;
      }

      setPendingRoles((prev) => [
        ...prev,
        {
          tempId: Math.random().toString(),
          scopeType: "CLUB",
          targetType: "CLUB",
          targetId: club.id,
          targetName: club.name,
          institutionName: club.institution?.name,
          roleKey: selectedClubRoleKey,
          roleName: ROLE_LABELS[selectedClubRoleKey] || selectedClubRoleKey,
        },
      ]);
      setSelectedOrdinaryClubId("");
      toast.success(`Rôle ajouté : ${ROLE_LABELS[selectedClubRoleKey]} (${club.name})`);
    }
  };

  const handleRemovePendingRole = (tempId: string) => {
    setPendingRoles((prev) => prev.filter((p) => p.tempId !== tempId));
  };

  // Reset Create Form
  const resetCreateForm = () => {
    setFirstName("");
    setLastName("");
    setUsername("");
    setEmail("");
    setPassword("");
    setPhone("");
    setCountry("TG");
    setCity("");
    setSystemRole("USER");
    setPendingRoles([]);
    setSelectedInstId("");
    setSelectedOfficialClubId("");
    setSelectedOrdinaryClubId("");
    setSelectedInstRoleKey("INSTITUTION_OWNER");
    setSelectedClubRoleKey("CLUB_PRESIDENT");
    setShowAcademicSection(false);
    setSchool("");
    setStudyDomain("");
    setSpecialty("");
    setDegreeLevel("");
    setAcademicYear("");
    setSkills("");
    setExperiences("");
    setLinkedinUrl("");
    setGithubUrl("");
  };

  // Submit Create User with initial Roles
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim() || !email.trim() || !password.trim()) {
      toast.error("Veuillez remplir tous les champs obligatoires (Prénom, Nom, Email, Mot de passe)");
      return;
    }

    if (!username.trim()) {
      handleAutoUsername();
      return;
    }

    setCreating(true);
    try {
      const payload = {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        username: username.trim().toLowerCase(),
        email: email.trim().toLowerCase(),
        password: password.trim(),
        phone: phone.trim() || null,
        country: country || "TG",
        city: city.trim() || null,
        systemRole: systemRole,
        school: school.trim() || null,
        studyDomain: studyDomain.trim() || null,
        specialty: specialty.trim() || null,
        degreeLevel: degreeLevel.trim() || null,
        academicYear: academicYear.trim() || null,
        skills: skills.trim() || null,
        experiences: experiences.trim() || null,
        linkedinUrl: linkedinUrl.trim() || null,
        githubUrl: githubUrl.trim() || null,
        roles: pendingRoles.map((r) => ({
          targetType: r.targetType,
          targetId: r.targetId,
          roleKey: r.roleKey,
        })),
      };

      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      toast.success(data.message || "Utilisateur créé et hiérarchie de rôles appliquée avec succès !");
      setShowCreateModal(false);
      resetCreateForm();
      fetchData();
    } catch (err: any) {
      toast.error(err.message || "Erreur lors de la création de l'utilisateur");
    } finally {
      setCreating(false);
    }
  };

  // Toggle user active / suspended
  const toggleUserActive = async (id: string, currentStatus: boolean) => {
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, isActive: !currentStatus }),
      });
      if (!res.ok) throw new Error("Erreur");
      toast.success(currentStatus ? "Compte suspendu" : "Compte réactivé");
      fetchData();
    } catch {
      toast.error("Action impossible");
    }
  };

  // Update System Role of a User
  const updateSystemRole = async (userId: string, newRole: SystemRoleType) => {
    try {
      // L'API modifie un utilisateur précis : /admin/users/{id}. L'ancien appel
      // visait la collection, qui n'accepte pas PATCH — d'où le refus muet.
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ systemRole: newRole }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.message || "Modification refusée.");
      }

      toast.success(`Rôle système mis à jour : ${SYSTEM_ROLE_LABELS[newRole]?.label || newRole}`);
      fetchData();
      if (userForRolesModal && userForRolesModal.id === userId) {
        setUserForRolesModal({ ...userForRolesModal, systemRole: newRole });
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Action impossible");
    }
  };

  // Assign a new hierarchical role to an existing user
  const handleAssignRoleToExistingUser = async () => {
    if (!userForRolesModal) return;

    let targetType: "INSTITUTION" | "CLUB" = "CLUB";
    let targetId = "";
    let roleKey = "";

    if (modalRoleScope === "OFFICIAL_CLUB") {
      if (!modalInstId || !modalOfficialClubId) {
        toast.error("Sélectionnez un établissement et son club officiel");
        return;
      }
      targetType = "CLUB";
      targetId = modalOfficialClubId;
      roleKey = modalClubRoleKey;
    } else if (modalRoleScope === "INSTITUTION") {
      if (!modalInstId) {
        toast.error("Sélectionnez un établissement");
        return;
      }
      targetType = "INSTITUTION";
      targetId = modalInstId;
      roleKey = modalInstRoleKey;
    } else {
      if (!modalOrdinaryClubId) {
        toast.error("Sélectionnez un club");
        return;
      }
      targetType = "CLUB";
      targetId = modalOrdinaryClubId;
      roleKey = modalClubRoleKey;
    }

    setAssigningRole(true);
    try {
      // Les rôles de page s'attribuent sur la page concernée, avec l'e-mail du
      // membre — l'ancien appel visait l'endpoint des rôles *système*, qui
      // attend un tout autre champ et refusait donc systématiquement.
      const res = await fetch(`/api/pages/${targetType}/${targetId}/roles`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: userForRolesModal.email, roleKey }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || data.error || "Attribution impossible.");

      toast.success(`Rôle "${ROLE_LABELS[roleKey] || roleKey}" attribué avec succès !`);
      modalOfficialClubId && setModalOfficialClubId("");
      modalOrdinaryClubId && setModalOrdinaryClubId("");

      await fetchData();

      const updatedUser = users.find((u) => u.id === userForRolesModal.id);
      if (updatedUser) {
        setUserForRolesModal(updatedUser);
      }
    } catch (err: any) {
      toast.error(err.message || "Erreur lors de l'attribution du rôle");
    } finally {
      setAssigningRole(false);
    }
  };

  // Revoke a page role from an existing user
  const handleRevokeRole = async (roleAssignmentId: string) => {
    if (!userForRolesModal) return;

    const assignment = (userForRolesModal.userPageRoles || []).find((r) => r.id === roleAssignmentId);
    const pageType = assignment?.pageType;
    const pageId = pageType === "INSTITUTION" ? assignment?.institutionId : assignment?.clubId;

    if (!pageType || !pageId) {
      toast.error("Rôle introuvable : rechargez la fiche de l'utilisateur.");
      return;
    }

    try {
      const res = await fetch(`/api/pages/${pageType}/${pageId}/roles`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: userForRolesModal.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || data.error || "Révocation impossible.");

      toast.success("Rôle révoqué avec succès !");
      await fetchData();

      setUserForRolesModal((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          userPageRoles: (prev.userPageRoles || []).filter((r) => r.id !== roleAssignmentId),
        };
      });
    } catch (err: any) {
      toast.error(err.message || "Erreur lors de la révocation");
    }
  };

  // Filtered users list
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      // 1. Keyword search
      if (search.trim()) {
        const q = search.toLowerCase();
        const fullName = `${u.firstName} ${u.lastName}`.toLowerCase();
        const emailMatch = u.email.toLowerCase().includes(q);
        const userMatch = u.username.toLowerCase().includes(q);
        const academicMatch =
          (u.school && u.school.toLowerCase().includes(q)) ||
          (u.specialty && u.specialty.toLowerCase().includes(q)) ||
          (u.studyDomain && u.studyDomain.toLowerCase().includes(q)) ||
          (u.skills && u.skills.toLowerCase().includes(q));
        const rolesMatch = (u.userPageRoles || []).some((r) => {
          const clubName = r.club?.name.toLowerCase() || "";
          const instName = r.institution?.name.toLowerCase() || r.club?.institution?.name.toLowerCase() || "";
          const roleTitle = r.role.name.toLowerCase();
          return clubName.includes(q) || instName.includes(q) || roleTitle.includes(q);
        });

        if (!fullName.includes(q) && !emailMatch && !userMatch && !academicMatch && !rolesMatch) {
          return false;
        }
      }

      // 2. Status filter
      if (statusFilter === "ACTIVE" && !u.isActive) return false;
      if (statusFilter === "INACTIVE" && u.isActive) return false;

      // 3. Role filter
      if (roleFilter !== "ALL") {
        if (roleFilter === "SUPER_ADMIN" && u.systemRole !== "SUPER_ADMIN") return false;
        if (roleFilter === "STUDENT" && u.systemRole !== "STUDENT") return false;
        if (roleFilter === "CLUB_LEADER" && u.systemRole !== "CLUB_LEADER") return false;
        if (roleFilter === "INSTITUTION_ADMIN" && u.systemRole !== "INSTITUTION_ADMIN") return false;
        if (roleFilter === "MODERATOR" && u.systemRole !== "MODERATOR") return false;
        if (roleFilter === "OFFICIAL_CLUB") {
          const hasOfficialClub = (u.userPageRoles || []).some((r) => r.club?.isOfficial);
          if (!hasOfficialClub) return false;
        }
        if (roleFilter === "INSTITUTION") {
          const hasInstRole = (u.userPageRoles || []).some((r) => r.pageType === "INSTITUTION");
          if (!hasInstRole) return false;
        }
        if (roleFilter === "CLUB") {
          const hasClubRole = (u.userPageRoles || []).some((r) => r.pageType === "CLUB");
          if (!hasClubRole) return false;
        }
      }

      return true;
    });
  }, [users, search, roleFilter, statusFilter]);

  // Dynamic counts
  const totalSuperAdmins = useMemo(() => users.filter((u) => u.systemRole === "SUPER_ADMIN").length, [users]);
  const totalLeaders = useMemo(
    () => users.filter((u) => u.systemRole === "CLUB_LEADER" || u.systemRole === "INSTITUTION_ADMIN").length,
    [users]
  );
  const totalWithPageRoles = useMemo(
    () => users.filter((u) => u.userPageRoles && u.userPageRoles.length > 0).length,
    [users]
  );

  return (
    <div className="space-y-8 animate-in fade-in-50 duration-200">
      {/* ─── HEADER ───────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold border border-blue-200 mb-2">
            <Shield size={13} />
            <span>Hiérarchisation &amp; Gouvernance Complète</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
            <Users size={26} className="text-[#202A8D]" />
            Utilisateurs &amp; Rôles Hiérarchiques
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl leading-relaxed">
            Créez des utilisateurs et attribuez des rôles précis selon la hiérarchie de la plateforme : rôles système (Étudiant, Leader, Admin, Modérateur), gouvernance d&apos;établissement (Direction, Doyen, Vie étudiante) et bureaux de clubs (Président, SG, Trésorier, etc.).
          </p>
        </div>

        {/* Bouton Créer un utilisateur & ses rôles */}
        <div className="flex items-center gap-2 shrink-0">
          <Button
            onClick={() => {
              resetCreateForm();
              setShowCreateModal(true);
            }}
            className="bg-[#202A8D] hover:bg-[#152843] text-white shadow-sm flex items-center gap-2 font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl cursor-pointer"
          >
            <UserPlus size={16} className="text-[#B45F2C]" />
            <span>+ Nouvel Utilisateur &amp; Rôles</span>
          </Button>
        </div>
      </div>

      {/* ─── STATS CARDS ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Total Utilisateurs</p>
            <p className="text-2xl font-black text-slate-900 mt-0.5">{users.length}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <Users size={20} />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Super Admins</p>
            <p className="text-2xl font-black text-amber-600 mt-0.5">{totalSuperAdmins}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
            <ShieldAlert size={20} />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Leaders &amp; Admins Système</p>
            <p className="text-2xl font-black text-indigo-600 mt-0.5">{totalLeaders}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
            <Crown size={20} />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Membres avec Rôles de Page</p>
            <p className="text-2xl font-black text-emerald-600 mt-0.5">{totalWithPageRoles}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <GraduationCap size={20} />
          </div>
        </div>
      </div>

      {/* ─── SEARCH & FILTER TOOLBAR ─────────────────────────────────────── */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
        <div className="flex flex-col md:flex-row items-center gap-3">
          <div className="w-full md:flex-1 relative">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Rechercher par nom, email, pseudo, club ou établissement..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-10 pl-9 pr-8 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-all"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="w-full md:w-auto flex items-center gap-2 shrink-0 flex-wrap">
            {/* Filter by Role */}
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 cursor-pointer hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              <option value="ALL">🎯 Tous les rôles</option>
              <optgroup label="Rôles Système">
                <option value="SUPER_ADMIN">👑 Super Administrateurs</option>
                <option value="INSTITUTION_ADMIN">🏛️ Administrateurs Établissement</option>
                <option value="CLUB_LEADER">👥 Responsables Associatifs</option>
                <option value="MODERATOR">🛡️ Modérateurs Plateforme</option>
                <option value="STUDENT">🎓 Étudiants Universitaires</option>
              </optgroup>
              <optgroup label="Affectations de Page">
                <option value="OFFICIAL_CLUB">🎓 Clubs Officiels d&apos;Établissement</option>
                <option value="INSTITUTION">🏛️ Gouvernance d&apos;Établissement</option>
                <option value="CLUB">👥 Bureaux &amp; Gestion de Clubs</option>
              </optgroup>
            </select>

            {/* Filter by Status */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 cursor-pointer hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              <option value="ALL">🔘 Tous les statuts</option>
              <option value="ACTIVE">✅ Actifs</option>
              <option value="INACTIVE">⛔ Suspendus</option>
            </select>
          </div>
        </div>

        {/* Indicators */}
        <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
          <span>
            Affichage de <strong className="text-slate-800">{filteredUsers.length}</strong> utilisateur(s) sur {users.length}
          </span>
          {(search || roleFilter !== "ALL" || statusFilter !== "ALL") && (
            <button
              onClick={() => {
                setSearch("");
                setRoleFilter("ALL");
                setStatusFilter("ALL");
              }}
              className="text-xs text-blue-600 hover:underline flex items-center gap-1 font-semibold cursor-pointer"
            >
              <RotateCcw size={11} /> Réinitialiser les filtres
            </button>
          )}
        </div>
      </div>

      {/* ─── USERS TABLE ─────────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3.5">Utilisateur &amp; Pays</th>
                <th className="px-4 py-3.5">Contact</th>
                <th className="px-4 py-3.5">Rôle Système</th>
                <th className="px-4 py-3.5">Hiérarchie Clubs &amp; Établissements</th>
                <th className="px-3 py-3.5 text-center">Statut</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-xs text-slate-400">
                    Chargement des utilisateurs et de leurs rôles hiérarchiques...
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-400 space-y-2">
                    <Users size={32} className="mx-auto text-slate-300" />
                    <p className="text-xs font-medium">Aucun utilisateur ne correspond aux critères.</p>
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => {
                  const rolesList = u.userPageRoles || [];
                  const sysMeta = SYSTEM_ROLE_LABELS[u.systemRole] || SYSTEM_ROLE_LABELS.USER;

                  return (
                    <tr key={u.id} className="hover:bg-[#F8FAFC]/60 transition-colors">
                      {/* Utilisateur */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-[#202A8D] text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs">
                            {u.firstName.charAt(0)}
                            {u.lastName.charAt(0)}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <p className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                                {u.firstName} {u.lastName}
                              </p>
                              <span title={getCountryName(u.country)} className="inline-flex">
                                <CountryFlag code={u.country} className="w-[16px] h-[12px]" />
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400">@{u.username}</p>
                            {(u.school || u.specialty) && (
                              <div
                                className="flex items-center gap-1 text-[11px] text-blue-700 font-medium mt-0.5 max-w-[220px] truncate"
                                title={`${u.school || ""}${u.specialty ? ` • ${u.specialty}` : ""}`}
                              >
                                <GraduationCap size={11} className="shrink-0 text-blue-600" />
                                <span className="truncate">
                                  {u.school}
                                  {u.specialty ? ` • ${u.specialty}` : ""}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Contact */}
                      <td className="px-4 py-4 text-xs text-slate-500 dark:text-slate-400">
                        <p className="font-medium text-slate-700">{u.email}</p>
                        {u.phone ? (
                          <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                            <Phone size={10} /> {u.phone}
                          </p>
                        ) : (
                          <span className="text-[10px] text-slate-300 italic">Pas de tél.</span>
                        )}
                      </td>

                      {/* Rôle Système */}
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full border ${sysMeta.badge}`}
                          title={sysMeta.description}
                        >
                          {u.systemRole === "SUPER_ADMIN" && <ShieldAlert size={12} className="text-amber-600" />}
                          {u.systemRole === "INSTITUTION_ADMIN" && <Building2 size={12} className="text-indigo-600" />}
                          {u.systemRole === "CLUB_LEADER" && <Crown size={12} className="text-emerald-600" />}
                          {u.systemRole === "STUDENT" && <GraduationCap size={12} className="text-blue-600" />}
                          {u.systemRole === "MODERATOR" && <Shield size={12} className="text-purple-600" />}
                          {sysMeta.short}
                        </span>
                      </td>

                      {/* Rôles Clubs & Établissements */}
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap gap-1.5 items-center max-w-md">
                          {rolesList.length === 0 ? (
                            <span className="text-[11px] text-slate-400 italic">
                              Aucune affectation de page
                            </span>
                          ) : (
                            rolesList.map((pr) => {
                              const isOfficialClub = pr.club?.isOfficial;
                              const isClub = pr.pageType === "CLUB";
                              const isInst = pr.pageType === "INSTITUTION";
                              const roleLabel = ROLE_LABELS[pr.role.key] || pr.role.name;

                              return (
                                <span
                                  key={pr.id}
                                  className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-lg border ${
                                    isOfficialClub
                                      ? "bg-purple-50 text-purple-800 border-purple-200"
                                      : isInst
                                      ? "bg-blue-50 text-blue-800 border-blue-200"
                                      : "bg-emerald-50 text-emerald-800 border-emerald-200"
                                  }`}
                                  title={`${roleLabel} sur ${isClub ? pr.club?.name : pr.institution?.name}`}
                                >
                                  {isOfficialClub && <GraduationCap size={11} className="text-purple-600" />}
                                  {isInst && <Building2 size={11} className="text-blue-600" />}
                                  {isClub && !isOfficialClub && <Award size={11} className="text-emerald-600" />}
                                  <span className="truncate max-w-[140px] font-bold">
                                    {isClub ? pr.club?.name : pr.institution?.name}
                                  </span>
                                  <span className="text-[10px] text-slate-500 font-normal">
                                    ({roleLabel.split("(")[0].trim()})
                                  </span>
                                </span>
                              );
                            })
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setUserForRolesModal(u);
                              setModalInstId("");
                              setModalOfficialClubId("");
                              setModalOrdinaryClubId("");
                            }}
                            className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded border border-dashed border-slate-300 text-slate-500 hover:text-blue-600 hover:border-blue-400 hover:bg-blue-50 transition-colors cursor-pointer"
                            title="Ajouter un rôle"
                          >
                            <Plus size={10} /> Rôle
                          </button>
                        </div>
                      </td>

                      {/* Statut */}
                      <td className="px-3 py-4 text-center">
                        {u.isActive ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                            Actif
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700">
                            Suspendu
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Gérer rôles */}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setUserForRolesModal(u);
                              setModalInstId("");
                              setModalOfficialClubId("");
                              setModalOrdinaryClubId("");
                            }}
                            className="text-xs text-[#202A8D] hover:bg-blue-50 font-semibold"
                            title="Paramétrer sa hiérarchie de rôles"
                          >
                            <Shield size={14} className="mr-1 text-blue-600" />
                            Gérer rôles
                          </Button>

                          {/* Suspendre / Activer */}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => toggleUserActive(u.id, u.isActive)}
                            className={`text-xs ${
                              u.isActive ? "text-[#EF4444] hover:bg-rose-50" : "text-[#22C55E] hover:bg-emerald-50"
                            }`}
                          >
                            {u.isActive ? <UserX size={14} className="mr-1" /> : <UserCheck size={14} className="mr-1" />}
                            {u.isActive ? "Suspendre" : "Activer"}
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
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════
          MODAL 1 : CRÉATION D'UTILISATEUR & PARAMÉTRAGE HIÉRARCHIQUE DES RÔLES
      ═══════════════════════════════════════════════════════════════════════════ */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-3xl my-8 overflow-hidden animate-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="px-6 py-5 bg-gradient-to-r from-[#202A8D] to-[#152843] text-white flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold flex items-center gap-2">
                  <UserPlus size={20} className="text-[#B45F2C]" />
                  Créer un utilisateur &amp; configurer ses rôles hiérarchiques
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  Définissez son profil, son rôle système global et ses affectations hiérarchiques (Direction d&apos;établissement, Bureau de club).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleCreateUser} className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
              {/* Section 1 : Identité */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 pb-1 border-b border-slate-100 flex items-center gap-1.5">
                  <Users size={14} className="text-blue-600" />
                  1. Informations d&apos;identité
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Prénom <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Edem"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nom de famille <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Mensah"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-bold text-slate-700">
                        Nom d&apos;utilisateur (@pseudo) <span className="text-rose-500">*</span>
                      </label>
                      <button
                        type="button"
                        onClick={handleAutoUsername}
                        className="text-[11px] text-blue-600 hover:underline flex items-center gap-1 font-semibold"
                      >
                        <Sparkles size={11} /> Auto-générer
                      </button>
                    </div>
                    <input
                      type="text"
                      required
                      placeholder="Ex: edem_mensah"
                      value={username}
                      onChange={(e) => setUsername(e.target.value.toLowerCase())}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Adresse Email <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="Ex: edem@univ.tg"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-bold text-slate-700">
                        Mot de passe temporaire <span className="text-rose-500">*</span>
                      </label>
                      <button
                        type="button"
                        onClick={handleGeneratePassword}
                        className="text-[11px] text-emerald-600 hover:underline flex items-center gap-1 font-semibold"
                      >
                        <Key size={11} /> Générer
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        required
                        placeholder="Minimum 6 caractères"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full h-10 pl-3 pr-10 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Téléphone (Optionnel)
                    </label>
                    <input
                      type="tel"
                      placeholder="Ex: +228 90 00 00 00"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                      <Globe size={13} className="text-blue-600" />
                      Pays de résidence
                    </label>
                    <SearchableCountrySelect
                      value={country}
                      onChange={(c) => setCountry(c || "TG")}
                      allowAll={false}
                      placeholder="Sélectionner le pays..."
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                      <MapPin size={13} className="text-emerald-600" />
                      Ville (Optionnel)
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: Lomé, Kara, Cotonou..."
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Section Optionnelle : Profil Académique & Compétences */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 overflow-hidden transition-all">
                <button
                  type="button"
                  onClick={() => setShowAcademicSection(!showAcademicSection)}
                  className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-slate-100/70 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                      <GraduationCap size={16} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-bold text-slate-800">
                          Parcours académique, compétences &amp; expériences
                        </p>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-600">
                          Facultatif
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        École, domaine, spécialité, compétences clés, expériences associatives et liens
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-slate-400 shrink-0">
                    <span className="text-[11px] font-medium hidden sm:inline">
                      {showAcademicSection ? "Masquer" : "Renseigner"}
                    </span>
                    {showAcademicSection ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </div>
                </button>

                {showAcademicSection && (
                  <div className="p-4 pt-2 border-t border-slate-200/80 space-y-3.5 bg-white animate-in slide-in-from-top-2 duration-150">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          École / Université
                        </label>
                        <input
                          type="text"
                          placeholder="Ex: Université de Lomé, ESGIS, IAEC..."
                          value={school}
                          onChange={(e) => setSchool(e.target.value)}
                          className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Domaine d&apos;études
                        </label>
                        <input
                          type="text"
                          placeholder="Ex: Informatique, Sciences Économiques..."
                          value={studyDomain}
                          onChange={(e) => setStudyDomain(e.target.value)}
                          className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Spécialité / Filière
                        </label>
                        <input
                          type="text"
                          placeholder="Ex: Génie Logiciel, Droit Privé..."
                          value={specialty}
                          onChange={(e) => setSpecialty(e.target.value)}
                          className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Niveau / Mention
                        </label>
                        <input
                          type="text"
                          placeholder="Ex: Licence 3, Master 2..."
                          value={degreeLevel}
                          onChange={(e) => setDegreeLevel(e.target.value)}
                          className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Promotion / Année
                        </label>
                        <input
                          type="text"
                          placeholder="Ex: Promotion 2026"
                          value={academicYear}
                          onChange={(e) => setAcademicYear(e.target.value)}
                          className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Compétences clés (séparées par des virgules)
                      </label>
                      <input
                        type="text"
                        placeholder="Ex: Trésorerie, Communication digitale, React, Gestion de projet..."
                        value={skills}
                        onChange={(e) => setSkills(e.target.value)}
                        className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Expériences &amp; projets associatifs
                      </label>
                      <textarea
                        rows={2}
                        placeholder="Ex: Membre actif du Club Robotique (2024-2025), Organisation de hackathon..."
                        value={experiences}
                        onChange={(e) => setExperiences(e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 resize-none"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Profil LinkedIn (URL)
                        </label>
                        <input
                          type="url"
                          placeholder="https://linkedin.com/in/..."
                          value={linkedinUrl}
                          onChange={(e) => setLinkedinUrl(e.target.value)}
                          className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Portfolio / GitHub (URL)
                        </label>
                        <input
                          type="url"
                          placeholder="https://github.com/..."
                          value={githubUrl}
                          onChange={(e) => setGithubUrl(e.target.value)}
                          className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Section 2 : Hiérarchie du Rôle Système Global */}
              <div className="space-y-3 pt-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 pb-1 border-b border-slate-100 flex items-center gap-1.5">
                  <Shield size={14} className="text-amber-600" />
                  2. Rôle Système Global (Niveau de privilège sur la plateforme)
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {(Object.keys(SYSTEM_ROLE_LABELS) as SystemRoleType[]).map((key) => {
                    const item = SYSTEM_ROLE_LABELS[key];
                    const isSelected = systemRole === key;

                    return (
                      <label
                        key={key}
                        onClick={() => setSystemRole(key)}
                        className={`p-3 rounded-2xl border text-left cursor-pointer transition-all flex flex-col justify-between ${
                          isSelected
                            ? "border-blue-600 bg-blue-50/60 ring-2 ring-blue-100 shadow-2xs"
                            : "border-slate-200 hover:border-slate-300 bg-white"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full border ${item.badge}`}
                          >
                            {key === "SUPER_ADMIN" && <ShieldAlert size={11} />}
                            {key === "INSTITUTION_ADMIN" && <Building2 size={11} />}
                            {key === "CLUB_LEADER" && <Crown size={11} />}
                            {key === "STUDENT" && <GraduationCap size={11} />}
                            {key === "MODERATOR" && <Shield size={11} />}
                            {item.short}
                          </span>
                          <input
                            type="radio"
                            name="systemRole"
                            checked={isSelected}
                            onChange={() => setSystemRole(key)}
                            className="text-blue-600"
                          />
                        </div>
                        <p className="text-xs font-bold text-slate-900">{item.label}</p>
                        <p className="text-[10px] text-slate-500 leading-snug mt-1">{item.description}</p>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Section 3 : Hiérarchie de Gestion (Clubs & Établissements) */}
              <div className="space-y-4 pt-2">
                <div className="flex items-center justify-between pb-1 border-b border-slate-100">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <Crown size={15} className="text-purple-600" />
                    3. Affectations Hiérarchiques (Bureaux de Clubs &amp; Établissements)
                  </h4>
                  <span className="text-[11px] font-semibold text-slate-400">
                    {pendingRoles.length} affectation(s) ajoutée(s)
                  </span>
                </div>

                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3.5">
                  <p className="text-xs text-slate-600">
                    Sélectionnez le niveau de gouvernance et le rôle précis à confier à cet utilisateur :
                  </p>

                  {/* Tabs Contexte */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setAddRoleScope("OFFICIAL_CLUB")}
                      className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all text-left flex items-center gap-2 cursor-pointer ${
                        addRoleScope === "OFFICIAL_CLUB"
                          ? "bg-purple-600 text-white border-purple-600 shadow-xs"
                          : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      <GraduationCap size={14} />
                      <span>Club Officiel</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setAddRoleScope("INSTITUTION")}
                      className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all text-left flex items-center gap-2 cursor-pointer ${
                        addRoleScope === "INSTITUTION"
                          ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                          : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      <Building2 size={14} />
                      <span>Établissement</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setAddRoleScope("CLUB")}
                      className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all text-left flex items-center gap-2 cursor-pointer ${
                        addRoleScope === "CLUB"
                          ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                          : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      <Users size={14} />
                      <span>Club Ordinaire</span>
                    </button>
                  </div>

                  {/* Formulaire dynamique selon le choix */}
                  <div className="pt-2">
                    {/* OPTION A : CLUB OFFICIEL D'ÉTABLISSEMENT */}
                    {addRoleScope === "OFFICIAL_CLUB" && (
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              1. Établissement
                            </label>
                            <select
                              value={selectedInstId}
                              onChange={(e) => {
                                setSelectedInstId(e.target.value);
                                setSelectedOfficialClubId("");
                              }}
                              className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800"
                            >
                              <option value="">-- Choisir établissement --</option>
                              {institutions.map((inst) => (
                                <option key={inst.id} value={inst.id}>
                                  {inst.name} {inst.city ? `(${inst.city})` : ""}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              2. Club Officiel
                            </label>
                            <select
                              value={selectedOfficialClubId}
                              onChange={(e) => setSelectedOfficialClubId(e.target.value)}
                              disabled={!selectedInstId}
                              className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800 disabled:bg-slate-100"
                            >
                              <option value="">
                                {selectedInstId
                                  ? officialClubsForSelectedInst.length > 0
                                    ? "-- Choisir club officiel --"
                                    : "Aucun club officiel rattaché"
                                  : "Choisir d'abord l'établissement"}
                              </option>
                              {officialClubsForSelectedInst.map((club) => (
                                <option key={club.id} value={club.id}>
                                  {club.name}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              3. Rôle dans le Bureau du Club
                            </label>
                            <select
                              value={selectedClubRoleKey}
                              onChange={(e) => setSelectedClubRoleKey(e.target.value)}
                              className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800"
                            >
                              {CLUB_ROLES_HIERARCHY.map((r) => (
                                <option key={r.key} value={r.key}>
                                  {r.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[11px] text-purple-700 font-semibold flex items-center gap-1">
                            <BadgeCheck size={12} /> Club Certifié de l&apos;Établissement
                          </span>
                          <Button
                            type="button"
                            size="sm"
                            onClick={handleAddPendingRole}
                            disabled={!selectedInstId || !selectedOfficialClubId}
                            className="bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs cursor-pointer"
                          >
                            <Plus size={13} className="mr-1" /> Ajouter ce rôle
                          </Button>
                        </div>
                      </div>
                    )}

                    {/* OPTION B : ÉTABLISSEMENT */}
                    {addRoleScope === "INSTITUTION" && (
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              1. Établissement (Université / École)
                            </label>
                            <select
                              value={selectedInstId}
                              onChange={(e) => setSelectedInstId(e.target.value)}
                              className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800"
                            >
                              <option value="">-- Choisir l&apos;établissement --</option>
                              {institutions.map((inst) => (
                                <option key={inst.id} value={inst.id}>
                                  {inst.name} {inst.city ? `(${inst.city})` : ""}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              2. Rôle Hiérarchique de Direction
                            </label>
                            <select
                              value={selectedInstRoleKey}
                              onChange={(e) => setSelectedInstRoleKey(e.target.value)}
                              className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800"
                            >
                              {INSTITUTION_ROLES_HIERARCHY.map((r) => (
                                <option key={r.key} value={r.key}>
                                  {r.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="flex items-center justify-end pt-1">
                          <Button
                            type="button"
                            size="sm"
                            onClick={handleAddPendingRole}
                            disabled={!selectedInstId}
                            className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs cursor-pointer"
                          >
                            <Plus size={13} className="mr-1" /> Ajouter cette fonction
                          </Button>
                        </div>
                      </div>
                    )}

                    {/* OPTION C : CLUB ORDINAIRE */}
                    {addRoleScope === "CLUB" && (
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              1. Choisir le Club
                            </label>
                            <select
                              value={selectedOrdinaryClubId}
                              onChange={(e) => setSelectedOrdinaryClubId(e.target.value)}
                              className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800"
                            >
                              <option value="">-- Choisir un club --</option>
                              {allClubs.map((club) => (
                                <option key={club.id} value={club.id}>
                                  {club.name} {club.institution ? `(${club.institution.name})` : "(Indépendant)"}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              2. Rôle dans le Bureau du Club
                            </label>
                            <select
                              value={selectedClubRoleKey}
                              onChange={(e) => setSelectedClubRoleKey(e.target.value)}
                              className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800"
                            >
                              {CLUB_ROLES_HIERARCHY.map((r) => (
                                <option key={r.key} value={r.key}>
                                  {r.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="flex items-center justify-end pt-1">
                          <Button
                            type="button"
                            size="sm"
                            onClick={handleAddPendingRole}
                            disabled={!selectedOrdinaryClubId}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer"
                          >
                            <Plus size={13} className="mr-1" /> Ajouter ce rôle
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Liste des rôles prêts à être assignés */}
                {pendingRoles.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <p className="text-xs font-bold text-slate-700">
                      Rôles hiérarchiques qui seront enregistrés pour le compte :
                    </p>
                    <div className="space-y-2">
                      {pendingRoles.map((pr) => (
                        <div
                          key={pr.tempId}
                          className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-white shadow-2xs"
                        >
                          <div className="flex items-center gap-2.5">
                            {pr.scopeType === "OFFICIAL_CLUB" ? (
                              <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
                                <GraduationCap size={16} />
                              </div>
                            ) : pr.scopeType === "INSTITUTION" ? (
                              <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                                <Building2 size={16} />
                              </div>
                            ) : (
                              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                                <Award size={16} />
                              </div>
                            )}

                            <div>
                              <p className="text-xs font-bold text-slate-900">{pr.targetName}</p>
                              <p className="text-[11px] text-slate-500">
                                <span className="font-semibold text-slate-700">{pr.roleName}</span>
                                {pr.institutionName ? ` • ${pr.institutionName}` : ""}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleRemovePendingRole(pr.tempId)}
                            className="text-rose-500 hover:text-rose-700 p-1.5 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Supprimer cette affectation"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Validation */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setShowCreateModal(false)}
                  className="text-xs font-semibold"
                >
                  Annuler
                </Button>
                <Button
                  type="submit"
                  loading={creating}
                  className="bg-[#202A8D] hover:bg-[#152843] text-white font-bold text-xs sm:text-sm px-6 py-2.5 rounded-xl shadow-sm cursor-pointer"
                >
                  Créer le compte &amp; valider la hiérarchie
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          MODAL 2 : GESTION DES RÔLES D'UN UTILISATEUR EXISTANT
      ═══════════════════════════════════════════════════════════════════════════ */}
      {userForRolesModal && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-2xl my-8 overflow-hidden animate-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="px-6 py-5 bg-[#202A8D] text-white flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold flex items-center gap-2">
                  <Shield size={20} className="text-[#B45F2C]" />
                  Gestion des Rôles : {userForRolesModal.firstName} {userForRolesModal.lastName}
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  @{userForRolesModal.username} • {userForRolesModal.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setUserForRolesModal(null)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
              {/* Profil Académique & Compétences du compte */}
              {(userForRolesModal.school || userForRolesModal.educations || userForRolesModal.specialty || userForRolesModal.skills || userForRolesModal.experiences) && (() => {
                let parsedEds: any[] = [];
                if (userForRolesModal.educations) {
                  try {
                    const parsed = JSON.parse(userForRolesModal.educations);
                    if (Array.isArray(parsed)) parsedEds = parsed;
                  } catch {}
                }

                let parsedExps: any[] = [];
                if (userForRolesModal.experiences) {
                  try {
                    const parsed = JSON.parse(userForRolesModal.experiences);
                    if (Array.isArray(parsed)) parsedExps = parsed;
                  } catch {}
                }

                return (
                  <div className="p-4 rounded-2xl bg-blue-50/50 border border-blue-100 space-y-3">
                    <p className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
                      <GraduationCap size={15} className="text-blue-600" />
                      Parcours Académique &amp; Compétences
                    </p>

                    {/* Formations multiples ou unique */}
                    {parsedEds.length > 0 ? (
                      <div className="space-y-1.5">
                        <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                          Formations &amp; Universités ({parsedEds.length}) :
                        </p>
                        <div className="space-y-1">
                          {parsedEds.map((ed: any, idx: number) => (
                            <div key={idx} className="p-2 rounded-xl bg-white border border-blue-100 text-xs text-slate-700 flex items-center justify-between">
                              <div>
                                <span className="font-bold text-slate-900">{ed.school || "Établissement non précisé"}</span>
                                {ed.field && <span className="text-blue-700"> • {ed.field}</span>}
                                {ed.degree && <span className="text-slate-500"> ({ed.degree})</span>}
                              </div>
                              {ed.year && <span className="text-[10px] font-semibold text-slate-400 bg-slate-50 px-2 py-0.5 rounded-md">{ed.year}</span>}
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700">
                        {userForRolesModal.school && (
                          <p><span className="font-semibold text-slate-500">Établissement :</span> {userForRolesModal.school}</p>
                        )}
                        {userForRolesModal.studyDomain && (
                          <p><span className="font-semibold text-slate-500">Domaine :</span> {userForRolesModal.studyDomain}</p>
                        )}
                        {userForRolesModal.specialty && (
                          <p><span className="font-semibold text-slate-500">Filière / Spécialité :</span> {userForRolesModal.specialty}</p>
                        )}
                        {userForRolesModal.degreeLevel && (
                          <p><span className="font-semibold text-slate-500">Niveau / Mention :</span> {userForRolesModal.degreeLevel}</p>
                        )}
                        {userForRolesModal.academicYear && (
                          <p><span className="font-semibold text-slate-500">Promotion :</span> {userForRolesModal.academicYear}</p>
                        )}
                      </div>
                    )}

                    {/* Compétences */}
                    {userForRolesModal.skills && (
                      <div className="pt-1">
                        <p className="font-semibold text-slate-500 text-[11px] mb-1">Compétences :</p>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {userForRolesModal.skills.split(",").map((sk, idx) => (
                            <span key={idx} className="px-2 py-0.5 rounded-md bg-white border border-blue-200 text-blue-800 text-[10px] font-semibold">
                              {sk.trim()}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Expériences */}
                    {parsedExps.length > 0 ? (
                      <div className="space-y-1.5 pt-1">
                        <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                          Expériences &amp; Projets ({parsedExps.length}) :
                        </p>
                        <div className="space-y-1">
                          {parsedExps.map((exp: any, idx: number) => (
                            <div key={idx} className="p-2 rounded-xl bg-white border border-blue-100 text-xs text-slate-700">
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-slate-900">{exp.title || "Poste / Rôle"}</span>
                                {exp.period && <span className="text-[10px] text-slate-400">{exp.period}</span>}
                              </div>
                              {exp.organization && <p className="text-[11px] text-slate-500">{exp.organization}</p>}
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : userForRolesModal.experiences ? (
                      <p className="text-xs text-slate-600 italic pt-1">{userForRolesModal.experiences}</p>
                    ) : null}
                  </div>
                );
              })()}

              {/* Rôle système de l'utilisateur avec sélecteur direct */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-slate-800">Rôle Système Global :</p>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                      SYSTEM_ROLE_LABELS[userForRolesModal.systemRole]?.badge || "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {SYSTEM_ROLE_LABELS[userForRolesModal.systemRole]?.label || userForRolesModal.systemRole}
                  </span>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <select
                    value={userForRolesModal.systemRole}
                    onChange={(e) => updateSystemRole(userForRolesModal.id, e.target.value as any)}
                    className="h-9 px-3 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 w-full"
                  >
                    {(Object.keys(SYSTEM_ROLE_LABELS) as SystemRoleType[]).map((rKey) => (
                      <option key={rKey} value={rKey}>
                        {SYSTEM_ROLE_LABELS[rKey].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Rôles affectés actuels */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 pb-1 border-b border-slate-100 flex items-center justify-between">
                  <span>Affectations actives ({userForRolesModal.userPageRoles?.length || 0})</span>
                </h4>

                {(!userForRolesModal.userPageRoles || userForRolesModal.userPageRoles.length === 0) ? (
                  <p className="text-xs text-slate-400 italic py-2 text-center">
                    Aucun rôle de gestion assigné sur un club ou établissement.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
                    {userForRolesModal.userPageRoles.map((pr) => {
                      const isOfficialClub = pr.club?.isOfficial;
                      const isClub = pr.pageType === "CLUB";
                      const isInst = pr.pageType === "INSTITUTION";

                      return (
                        <div key={pr.id} className="p-3.5 flex items-center justify-between bg-white hover:bg-slate-50/50">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold ${
                                isOfficialClub
                                  ? "bg-purple-50 text-purple-600"
                                  : isInst
                                  ? "bg-blue-50 text-blue-600"
                                  : "bg-emerald-50 text-emerald-600"
                              }`}
                            >
                              {isOfficialClub ? <GraduationCap size={16} /> : isInst ? <Building2 size={16} /> : <Award size={16} />}
                            </div>
                            <div>
                              <p className="text-xs font-bold text-slate-900">
                                {isClub ? pr.club?.name : pr.institution?.name}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                <strong className="text-slate-800">{ROLE_LABELS[pr.role.key] || pr.role.name}</strong>
                                {isOfficialClub && ` • Club Officiel (${pr.club?.institution?.name || "Université"})`}
                              </p>
                            </div>
                          </div>

                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRevokeRole(pr.id)}
                            className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 text-xs font-bold"
                            title="Révoquer ce rôle"
                          >
                            <Trash2 size={14} className="mr-1" /> Révoquer
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Formulaire d'attribution d'un nouveau rôle */}
              <div className="p-5 bg-blue-50/40 rounded-2xl border border-blue-100 space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-blue-900 flex items-center gap-1.5">
                  <Plus size={14} className="text-blue-600" />
                  Attribuer une nouvelle affectation hiérarchique
                </h4>

                {/* Tabs Contexte */}
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setModalRoleScope("OFFICIAL_CLUB")}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all text-center cursor-pointer ${
                      modalRoleScope === "OFFICIAL_CLUB"
                        ? "bg-purple-600 text-white border-purple-600 shadow-2xs"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    🎓 Club Officiel
                  </button>

                  <button
                    type="button"
                    onClick={() => setModalRoleScope("INSTITUTION")}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all text-center cursor-pointer ${
                      modalRoleScope === "INSTITUTION"
                        ? "bg-blue-600 text-white border-blue-600 shadow-2xs"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    🏛️ Établissement
                  </button>

                  <button
                    type="button"
                    onClick={() => setModalRoleScope("CLUB")}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all text-center cursor-pointer ${
                      modalRoleScope === "CLUB"
                        ? "bg-emerald-600 text-white border-emerald-600 shadow-2xs"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    👥 Club Ordinaire
                  </button>
                </div>

                {/* Champs dynamiques selon le contexte */}
                {modalRoleScope === "OFFICIAL_CLUB" && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          Établissement
                        </label>
                        <select
                          value={modalInstId}
                          onChange={(e) => {
                            setModalInstId(e.target.value);
                            setModalOfficialClubId("");
                          }}
                          className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800"
                        >
                          <option value="">-- Établissement --</option>
                          {institutions.map((i) => (
                            <option key={i.id} value={i.id}>
                              {i.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          Club Officiel
                        </label>
                        <select
                          value={modalOfficialClubId}
                          onChange={(e) => setModalOfficialClubId(e.target.value)}
                          disabled={!modalInstId}
                          className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800 disabled:bg-slate-100"
                        >
                          <option value="">
                            {modalInstId
                              ? officialClubsForModalInst.length > 0
                                ? "-- Club officiel --"
                                : "Aucun club officiel"
                              : "Choisir d'abord l'établissement"}
                          </option>
                          {officialClubsForModalInst.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          Rôle au Bureau
                        </label>
                        <select
                          value={modalClubRoleKey}
                          onChange={(e) => setModalClubRoleKey(e.target.value)}
                          className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800"
                        >
                          {CLUB_ROLES_HIERARCHY.map((r) => (
                            <option key={r.key} value={r.key}>
                              {r.shortLabel}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {modalRoleScope === "INSTITUTION" && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          Établissement
                        </label>
                        <select
                          value={modalInstId}
                          onChange={(e) => setModalInstId(e.target.value)}
                          className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800"
                        >
                          <option value="">-- Choisir établissement --</option>
                          {institutions.map((i) => (
                            <option key={i.id} value={i.id}>
                              {i.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          Fonction de Direction
                        </label>
                        <select
                          value={modalInstRoleKey}
                          onChange={(e) => setModalInstRoleKey(e.target.value)}
                          className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800"
                        >
                          {INSTITUTION_ROLES_HIERARCHY.map((r) => (
                            <option key={r.key} value={r.key}>
                              {r.shortLabel}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {modalRoleScope === "CLUB" && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          Club Ordinaire
                        </label>
                        <select
                          value={modalOrdinaryClubId}
                          onChange={(e) => setSelectedOrdinaryClubId(e.target.value)}
                          className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800"
                        >
                          <option value="">-- Choisir un club --</option>
                          {allClubs.map((club) => (
                            <option key={club.id} value={club.id}>
                              {club.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          Rôle au Bureau
                        </label>
                        <select
                          value={modalClubRoleKey}
                          onChange={(e) => setModalClubRoleKey(e.target.value)}
                          className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800"
                        >
                          {CLUB_ROLES_HIERARCHY.map((r) => (
                            <option key={r.key} value={r.key}>
                              {r.shortLabel}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-end pt-1">
                  <Button
                    type="button"
                    size="sm"
                    loading={assigningRole}
                    onClick={handleAssignRoleToExistingUser}
                    className="bg-[#202A8D] hover:bg-[#152843] text-white font-bold text-xs"
                  >
                    <Plus size={13} className="mr-1" /> Attribuer cet accès
                  </Button>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setUserForRolesModal(null)}
                className="text-xs font-bold cursor-pointer"
              >
                Fermer
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
