/**
 * Référentiel des types d'établissement.
 *
 * Source unique : la liste était auparavant dupliquée dans le filtre, la carte,
 * la fiche détaillée et le back-office — avec un libellé de repli erroné qui
 * affichait « Institut Supérieur » pour tout type inconnu.
 */

export interface InstitutionTypeOption {
  value: string;
  /** Libellé complet (fiche détaillée, sélecteurs). */
  label: string;
  /** Libellé court (badge de carte). */
  short: string;
}

export const INSTITUTION_TYPES: InstitutionTypeOption[] = [
  { value: "UNIVERSITE_PUBLIQUE", label: "Université publique", short: "Univ. Publique" },
  { value: "UNIVERSITE_PRIVEE", label: "Université privée", short: "Univ. Privée" },
  { value: "GRANDE_ECOLE", label: "Grande école", short: "Grande École" },
  { value: "INSTITUT_SUPERIEUR", label: "Institut supérieur", short: "Institut Supérieur" },
  { value: "CENTRE_FORMATION", label: "Centre de formation", short: "Centre de Formation" },
  {
    value: "ETABLISSEMENT_SUPERIEUR",
    label: "Établissement d'enseignement supérieur",
    short: "Enseignement Sup.",
  },
];

const BY_VALUE = new Map(INSTITUTION_TYPES.map((type) => [type.value, type]));

/** Libellé complet, ou `null` si le type est inconnu/vide (aucun badge affiché). */
export function institutionTypeLabel(value?: string | null): string | null {
  if (!value) return null;

  return BY_VALUE.get(value)?.label ?? null;
}

/** Libellé court pour les badges, ou `null` si le type est inconnu/vide. */
export function institutionTypeShortLabel(value?: string | null): string | null {
  if (!value) return null;

  return BY_VALUE.get(value)?.short ?? null;
}
