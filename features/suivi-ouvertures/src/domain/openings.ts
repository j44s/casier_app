/*
 * Suivi des ouvertures : dossiers et propriétaires, collectes d'adhésion, invitations. Types, états et règles pures.
 */
import { intlLocale, type Locale } from "@casier/core/i18n";
import type { LegalForm } from "@casier/core/mock";

/** Jour `AAAA-MM-JJ` au format court de la langue (chaîne vide si absent). */
export const formatDay = (d: string, locale: Locale) =>
  d ? new Date(`${d}T00:00`).toLocaleDateString(intlLocale(locale)) : "";

/* ---------- dossiers et propriétaires ---------- */

export type OwnerStatus = "actif" | "invite" | "non-invite";

export type Owner = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  status: OwnerStatus;
  invitedAt: string;
  activatedAt: string;
  lastLogin: string;
};

export type Dossier = {
  id: string;
  fileNumber: string;
  name: string;
  legalForm: LegalForm;
  importDate: string;
  owners: Owner[];
};

/**
 * État d'ouverture d'un dossier, du moins avancé au plus avancé (libellé traduit : `stages.<value>`, `tone` : ton de
 * la pastille `StatusBadge`).
 */
export const STAGES = [
  { value: "sans", tone: "neutral", bar: "bg-muted-foreground/40" },
  {
    value: "a-inviter",
    tone: "danger",
    bar: "bg-rose-500",
  },
  {
    value: "invite",
    tone: "warning",
    bar: "bg-amber-500",
  },
  {
    value: "partiel",
    tone: "info",
    bar: "bg-sky-500",
  },
  {
    value: "ouvert",
    tone: "success",
    bar: "bg-emerald-500",
  },
] as const;
export type Stage = (typeof STAGES)[number]["value"];
export const stageInfo = (s: Stage) => STAGES.find((x) => x.value === s)!;

export function dossierStage(d: Dossier): Stage {
  const total = d.owners.length;
  const active = d.owners.filter((o) => o.status === "actif").length;
  if (!total) return "sans";
  if (active === total) return "ouvert";
  if (active) return "partiel";
  return d.owners.some((o) => o.status === "invite") ? "invite" : "a-inviter";
}
export const activeOwners = (d: Dossier) => d.owners.filter((o) => o.status === "actif").length;

/* ---------- collectes d'adhésion ---------- */

export type PieceStatus = "manquante" | "a-valider" | "validee" | "refusee";
/** Pièces demandées pour une adhésion, dans l'ordre d'affichage (libellé traduit : `pieces.<kind>`). */
export const PIECE_KINDS = ["kbis", "statutes", "idCard", "rib", "sepaMandate", "engagementLetter"] as const;
export type PieceKind = (typeof PIECE_KINDS)[number];
type Piece = { kind: PieceKind; status: PieceStatus; updatedAt: string };

export type Collection = {
  id: string;
  company: string;
  contact: string;
  email: string;
  startedAt: string;
  updatedAt: string;
  approved: boolean;
  pieces: Piece[];
};

export const toReview = (c: Collection) => c.pieces.filter((p) => p.status === "a-valider").length;
/** Pièces manquantes ou refusées (à redemander). */
export const missing = (c: Collection) =>
  c.pieces.filter((p) => p.status === "manquante" || p.status === "refusee").length;
export const piecesDone = (c: Collection) => c.pieces.filter((p) => p.status === "validee").length;
export const canApprove = (c: Collection) => c.pieces.every((p) => p.status === "validee");

/* ---------- invitations ---------- */

export type InvitationStatus = "prete" | "erreur" | "envoyee";
/** États d'une invitation (libellé traduit : `invitations.status.<value>`). */
export const INVITATION_STATUSES = [
  { value: "prete", tone: "info" },
  { value: "erreur", tone: "danger" },
  { value: "envoyee", tone: "success" },
] as const;
export const invitationInfo = (s: InvitationStatus) => INVITATION_STATUSES.find((x) => x.value === s)!;

/** Problème d'adresse d'un destinataire (libellé traduit : `invitations.recipientError.<error>`). */
type RecipientError = "invalid" | "missing";
export type Recipient = { id: string; name: string; email: string; error?: RecipientError };
export type Invitation = {
  id: string;
  fileNumber: string;
  name: string;
  date: string;
  status: InvitationStatus;
  recipients: Recipient[];
};
