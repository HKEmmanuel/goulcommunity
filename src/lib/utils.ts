import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { formatDistanceToNow, format } from "date-fns";
import { fr } from "date-fns/locale";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatRelativeDate(date: Date | string) {
  return formatDistanceToNow(new Date(date), { addSuffix: true, locale: fr });
}

export function formatDate(date: Date | string, pattern = "dd MMM yyyy") {
  return format(new Date(date), pattern, { locale: fr });
}

export function slugify(text: string) {
  return text
    .toString()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

export function getInitials(firstName: string, lastName: string) {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}

export function truncate(str: string, length: number) {
  return str.length > length ? `${str.substring(0, length)}...` : str;
}

export const VERIFICATION_STATUS_LABELS: Record<string, string> = {
  UNVERIFIED: "Non vérifié",
  CLAIMED: "En cours de vérification",
  VERIFIED: "Vérifié",
  SUSPENDED: "Suspendu",
  REJECTED: "Rejeté",
};

export const POST_TYPE_LABELS: Record<string, string> = {
  NEWS: "Actualité",
  ANNOUNCEMENT: "Annonce",
  EVENT: "Événement",
  PRACTICAL: "Information pratique",
  OFFICIAL: "Communication officielle",
};

export const POST_STATUS_LABELS: Record<string, string> = {
  DRAFT: "Brouillon",
  PUBLISHED: "Publié",
  WITHDRAWN: "Retiré",
};

// ─── Rôles Système Globaux (Plateforme) ───────────────────────────────────────
export const SYSTEM_ROLE_LABELS: Record<
  string,
  { label: string; badge: string; description: string; short: string }
> = {
  USER: {
    label: "Utilisateur standard",
    short: "Utilisateur",
    badge: "bg-slate-100 text-slate-700 border-slate-200",
    description: "Accès public, abonnements et consultation des flux d'actualités",
  },
  STUDENT: {
    label: "Étudiant universitaire",
    short: "Étudiant",
    badge: "bg-blue-50 text-blue-700 border-blue-200",
    description: "Étudiant certifié participant aux activités et clubs des campus",
  },
  CLUB_LEADER: {
    label: "Responsable Associatif",
    short: "Leader Associatif",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
    description: "Membre de bureau exécutif ou coordinateur de clubs étudiants",
  },
  INSTITUTION_ADMIN: {
    label: "Administrateur Établissement",
    short: "Admin Établissement",
    badge: "bg-indigo-50 text-indigo-700 border-indigo-200",
    description: "Personnel administratif ou académique d'un établissement d'enseignement supérieur",
  },
  MODERATOR: {
    label: "Modérateur Plateforme",
    short: "Modérateur",
    badge: "bg-purple-50 text-purple-700 border-purple-200",
    description: "Modération des publications, signalements et respect de la charte",
  },
  SUPER_ADMIN: {
    label: "Super Administrateur",
    short: "Super Admin",
    badge: "bg-amber-50 text-amber-800 border-amber-200 shadow-2xs",
    description: "Contrôle global, souverain et technique de toute la plateforme",
  },
};

// ─── Rôles Hiérarchiques (Établissements & Clubs) ────────────────────────────
export const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Administrateur général",

  // Hiérarchie Établissement
  INSTITUTION_OWNER: "Recteur / Président (Direction Suprême)",
  INSTITUTION_MANAGER: "Doyen / Gestionnaire Académique",
  INSTITUTION_STUDENT_AFFAIRS: "Directeur de la Vie Étudiante",
  INSTITUTION_COMMUNICATION: "Chargé de Communication Officielle",

  // Hiérarchie Club (Officiel ou Ordinaire)
  CLUB_PRESIDENT: "Président du Club",
  CLUB_VICE_PRESIDENT: "Vice-Président",
  CLUB_SECRETARY: "Secrétaire Général",
  CLUB_TREASURER: "Trésorier Général",
  CLUB_COMMUNICATION: "Responsable Communication & Événements",
  CLUB_MODERATOR: "Modérateur & Animateur",
  CLUB_MEMBER: "Membre Actif du Club",
  CLUB_MANAGER: "Gestionnaire de Club",
};

// Hiérarchie ordonnée pour les sélecteurs UI
export const INSTITUTION_ROLES_HIERARCHY = [
  {
    key: "INSTITUTION_OWNER",
    label: "1. Recteur / Président / Directeur Général",
    shortLabel: "Direction Suprême",
    description: "Autorité légale suprême, agrément des clubs et contrôle total",
  },
  {
    key: "INSTITUTION_MANAGER",
    label: "2. Doyen / Directeur Académique & Administratif",
    shortLabel: "Gestionnaire Académique",
    description: "Gestion quotidienne, publications académiques et accès",
  },
  {
    key: "INSTITUTION_STUDENT_AFFAIRS",
    label: "3. Directeur de la Vie Étudiante & Universitaire",
    shortLabel: "Directeur Vie Étudiante",
    description: "Supervision des clubs officiels et validation des affiliations",
  },
  {
    key: "INSTITUTION_COMMUNICATION",
    label: "4. Chargé de Communication Officielle",
    shortLabel: "Chargé de Communication",
    description: "Diffusion des actualités et alertes officielles de l'établissement",
  },
];

export const CLUB_ROLES_HIERARCHY = [
  {
    key: "CLUB_PRESIDENT",
    label: "1. Président du Bureau du Club",
    shortLabel: "Président",
    description: "Direction exécutive, représentation légale et demandes d'affiliation",
  },
  {
    key: "CLUB_VICE_PRESIDENT",
    label: "2. Vice-Président",
    shortLabel: "Vice-Président",
    description: "Suppléance du président et coordination des projets",
  },
  {
    key: "CLUB_SECRETARY",
    label: "3. Secrétaire Général",
    shortLabel: "Secrétaire Général",
    description: "Administration, tenue des registres et gestion des membres",
  },
  {
    key: "CLUB_TREASURER",
    label: "4. Trésorier Général",
    shortLabel: "Trésorier Général",
    description: "Gestion de la trésorerie, cotisations et budgets des événements",
  },
  {
    key: "CLUB_COMMUNICATION",
    label: "5. Responsable Communication & Événements",
    shortLabel: "Communication & Événements",
    description: "Affiches, annonces publiques et couverture des activités",
  },
  {
    key: "CLUB_MODERATOR",
    label: "6. Modérateur & Animateur",
    shortLabel: "Modérateur",
    description: "Animation des échanges et modération de l'espace communautaire",
  },
  {
    key: "CLUB_MEMBER",
    label: "7. Membre Actif Certifié",
    shortLabel: "Membre Actif",
    description: "Membre officiel enregistré ayant accès aux activités internes",
  },
  {
    key: "CLUB_MANAGER",
    label: "Gestionnaire Général (Historique)",
    shortLabel: "Gestionnaire",
    description: "Accès de gestion globale du club",
  },
];
