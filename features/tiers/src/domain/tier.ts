import { formatIban, isValidIban } from "@casier/core/iban";
import type { LegalForm } from "@casier/core/mock";
import { isValidEmail } from "@casier/core/validation";

/**
 * Référentiel unique des tiers (clients et fournisseurs) de l'entreprise, avec rôles cumulables.
 * Pur : ni React, ni navigateur, ni Node (partagé entre l'interface et `server/storage.ts`).
 */

export const TIER_ROLES = ["client", "fournisseur"] as const;
export type TierRole = (typeof TIER_ROLES)[number];

/** Genre du tiers : conditionne les champs affichés et normalisés. */
export const TIER_KINDS = [
  "entreprise-francaise",
  "entreprise-etrangere",
  "particulier",
  "association",
  "administration",
] as const;
export type TierKind = (typeof TIER_KINDS)[number];

export const PAYMENT_MEANS = ["virement", "prelevement", "cheque", "carte", "especes"] as const;
type PaymentMeans = (typeof PAYMENT_MEANS)[number];

export const PAYMENT_TERMS = ["reception", "30-jours", "45-jours-fin-de-mois", "60-jours"] as const;
type PaymentTerms = (typeof PAYMENT_TERMS)[number];

/** Nombre de jours de la condition de règlement, pour l'afficher en clair. */
export const PAYMENT_TERMS_DAYS: Record<PaymentTerms, number> = {
  reception: 0,
  "30-jours": 30,
  "45-jours-fin-de-mois": 45,
  "60-jours": 60,
};

export type Tier = {
  id: string;
  /** Rôles cumulables : un tiers est client, fournisseur ou les deux (au moins un rôle). */
  roles: TierRole[];
  kind: TierKind;
  /** Dénomination sociale, ou nom et prénom d'un particulier. */
  name: string;
  /** Personne à contacter (vide : la fiche elle-même). */
  contact: string;
  /** SIREN (9 chiffres) ou SIRET (14), sans espace ; vide hors organisme français. */
  siret: string;
  /** Identifiant d'adressage de la facturation électronique (annuaire PPF). */
  addressingId: string;
  address: string;
  postalCode: string;
  city: string;
  /** Pays, pour une entreprise étrangère (vide sinon : France implicite). */
  country: string;
  /** Numéro de TVA intracommunautaire, en majuscules sans espace. */
  vatNumber: string;
  /** Forme juridique (entreprise française uniquement). */
  legalForm: LegalForm | "";
  /** Numéro de client (si rôle `client`). */
  customerNumber: string;
  /** Numéro de fournisseur (si rôle `fournisseur`). */
  supplierNumber: string;
  paymentMeans: PaymentMeans | "";
  paymentTerms: PaymentTerms | "";
  iban: string;
  email: string;
  createdAt?: number;
  updatedAt?: number;
};

export type TierDraft = Omit<Tier, "id" | "createdAt" | "updatedAt">;
export type TierField = keyof TierDraft;

export const EMPTY_TIER = (defaultRole: TierRole = "client"): TierDraft => ({
  roles: [defaultRole],
  kind: "entreprise-francaise",
  name: "",
  contact: "",
  siret: "",
  addressingId: "",
  address: "",
  postalCode: "",
  city: "",
  country: "",
  vatNumber: "",
  legalForm: "",
  customerNumber: "",
  supplierNumber: "",
  paymentMeans: "",
  paymentTerms: "",
  iban: "",
  email: "",
});

export const hasRole = (tier: Pick<Tier, "roles">, role: TierRole) => tier.roles.includes(role);

export const toDraft = ({ id: _id, createdAt: _c, updatedAt: _u, ...draft }: Tier): TierDraft => ({
  ...draft,
  roles: [...draft.roles],
});

/** Vrai pour les genres français pouvant porter un SIREN / SIRET. */
export const supportsSiret = (kind: TierKind) =>
  kind === "entreprise-francaise" || kind === "association" || kind === "administration";

const compact = (s: string) => s.replace(/\s/g, "");

/** Valeurs enregistrées : rôles dédupliqués, espaces retirés, SIRET sans espace, TVA en majuscules, IBAN normalisé. */
const normalizeTier = (d: TierDraft): TierDraft => {
  const roles = TIER_ROLES.filter((r) => d.roles.includes(r));
  return {
    ...d,
    roles,
    name: d.name.trim(),
    contact: d.contact.trim(),
    siret: supportsSiret(d.kind) ? compact(d.siret) : "",
    addressingId: d.addressingId.trim(),
    address: d.address.trim(),
    postalCode: d.postalCode.trim(),
    city: d.city.trim(),
    country: d.kind === "entreprise-etrangere" ? d.country.trim() : "",
    vatNumber: compact(d.vatNumber).toUpperCase(),
    legalForm: d.kind === "entreprise-francaise" ? d.legalForm : "",
    customerNumber: roles.includes("client") ? d.customerNumber.trim() : "",
    supplierNumber: roles.includes("fournisseur") ? d.supplierNumber.trim() : "",
    iban: d.iban.trim() ? formatIban(d.iban) : "",
    email: d.email.trim(),
  };
};

type TierError = "required" | "roles" | "siret" | "vatNumber" | "email" | "iban";

/** Erreurs par champ (vide : fiche valide). Dénomination et au moins un rôle sont obligatoires. */
export function validateTier(draft: TierDraft): Partial<Record<TierField, TierError>> {
  const d = normalizeTier(draft);
  const errors: Partial<Record<TierField, TierError>> = {};
  if (!d.roles.length) errors.roles = "roles";
  if (!d.name) errors.name = "required";
  if (d.siret && !/^(\d{9}|\d{14})$/.test(d.siret)) errors.siret = "siret";
  if (d.vatNumber && !/^[A-Z]{2}[0-9A-Z]{2,13}$/.test(d.vatNumber)) errors.vatNumber = "vatNumber";
  if (d.email && !isValidEmail(d.email)) errors.email = "email";
  if (d.iban && !isValidIban(d.iban)) errors.iban = "iban";
  return errors;
}

export class TierValidationError extends Error {
  constructor(
    readonly code: TierError | "invalid",
    readonly field?: TierField,
  ) {
    super(field ? `${field}: ${code}` : code);
  }
}

const str = (v: unknown) => (typeof v === "string" ? v : "");

/** Nettoie un brouillon reçu par l'API : mêmes règles que le formulaire. */
export function sanitizeTier(raw: unknown): TierDraft {
  if (!raw || typeof raw !== "object") throw new TierValidationError("invalid");
  const r = raw as Partial<Record<TierField, unknown>>;
  const roles = Array.isArray(r.roles) ? TIER_ROLES.filter((role) => (r.roles as unknown[]).includes(role)) : [];
  const kind = TIER_KINDS.includes(r.kind as TierKind) ? (r.kind as TierKind) : "entreprise-francaise";
  const paymentMeans = PAYMENT_MEANS.includes(r.paymentMeans as PaymentMeans) ? (r.paymentMeans as PaymentMeans) : "";
  const paymentTerms = PAYMENT_TERMS.includes(r.paymentTerms as PaymentTerms) ? (r.paymentTerms as PaymentTerms) : "";
  const draft = normalizeTier({
    roles,
    kind,
    name: str(r.name),
    contact: str(r.contact),
    siret: str(r.siret),
    addressingId: str(r.addressingId),
    address: str(r.address),
    postalCode: str(r.postalCode),
    city: str(r.city),
    country: str(r.country),
    vatNumber: str(r.vatNumber),
    legalForm: str(r.legalForm) as LegalForm | "",
    customerNumber: str(r.customerNumber),
    supplierNumber: str(r.supplierNumber),
    paymentMeans,
    paymentTerms,
    iban: str(r.iban),
    email: str(r.email),
  });
  const errors = validateTier(draft);
  const first = (Object.entries(errors) as [TierField, TierError][])[0];
  if (first) throw new TierValidationError(first[1], first[0]);
  return draft;
}

/** « 79338444700017 » → « 793 384 447 00017 » ; SIREN : « 793 384 447 ». */
export const formatSiret = (siret: string) =>
  siret.length === 14 || siret.length === 9
    ? `${siret.slice(0, 3)} ${siret.slice(3, 6)} ${siret.slice(6, 9)} ${siret.slice(9)}`.trim()
    : siret;

/** Prochain numéro libre (« C-0006 » pour client, « F-0009 » pour fournisseur). */
export function nextTierNumber(tiers: readonly Tier[], role: TierRole): string {
  const prefix = role === "client" ? "C-" : "F-";
  const max = tiers.reduce((m, t) => {
    const raw = role === "client" ? t.customerNumber : t.supplierNumber;
    const n = Number(raw.replace(prefix, ""));
    return Number.isFinite(n) && raw.startsWith(prefix) ? Math.max(m, n) : m;
  }, 0);
  return `${prefix}${String(max + 1).padStart(4, "0")}`;
}

/** Action de déplacement / cumul / retrait entre les rôles client et fournisseur. */
type TierRoleAction =
  | { kind: "move"; from: TierRole; to: TierRole }
  | { kind: "add"; role: TierRole }
  | { kind: "remove"; role: TierRole };

/**
 * Calcule le brouillon après un changement de rôle (`move`, `add` ou `remove`) en attribuant le prochain numéro libre
 * au rôle ajouté s'il n'en a pas encore. Empêche de laisser la liste des rôles vide.
 */
export function changeTierRoles(tier: Tier, allTiers: readonly Tier[], action: TierRoleAction): TierDraft {
  const draft = toDraft(tier);
  let roles = [...draft.roles];
  if (action.kind === "move") {
    roles = [...new Set([...roles.filter((r) => r !== action.from), action.to])];
  } else if (action.kind === "add") {
    if (!roles.includes(action.role)) roles.push(action.role);
  } else {
    const next = roles.filter((r) => r !== action.role);
    if (next.length) roles = next;
  }
  const addedRole = action.kind === "move" ? action.to : action.kind === "add" ? action.role : null;
  const customerNumber =
    addedRole === "client" && !draft.customerNumber ? nextTierNumber(allTiers, "client") : draft.customerNumber;
  const supplierNumber =
    addedRole === "fournisseur" && !draft.supplierNumber
      ? nextTierNumber(allTiers, "fournisseur")
      : draft.supplierNumber;
  return normalizeTier({ ...draft, roles, customerNumber, supplierNumber });
}
