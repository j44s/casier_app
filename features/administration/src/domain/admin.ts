/*
 * Administration : entreprises, utilisateurs (collaborateurs, adhérents, invités) et contacts du cabinet.
 * Types, statuts et formatages.
 */
import { today } from "@casier/core/dates";
import type { LegalForm } from "@casier/core/mock";
import type { Role } from "@casier/core/roles";

/* ---------- entreprises ---------- */

export type AdminCompany = {
  id: string;
  fileNumber: string;
  name: string;
  email: string;
  siret: string;
  legalForm: LegalForm;
  adminManagement: boolean;
};

export const formatSiret = (s: string) => `${s.slice(0, 3)} ${s.slice(3, 6)} ${s.slice(6, 9)} ${s.slice(9)}`;

/* ---------- collaborateurs ---------- */

/** Statuts d'un utilisateur (libellés traduits par l'interface : `users.statuses.<statut>`). */
export const COLLABORATOR_STATUSES = ["actif", "invitation", "inactif"] as const;
export type CollaboratorStatus = (typeof COLLABORATOR_STATUSES)[number];

/** Utilisateur de l'application (collaborateur, adhérent ou invité, selon son rôle). */
export type Collaborator = {
  /** Pour un compte de démonstration : l'id du compte (les droits d'accès s'y appliquent à la connexion). */
  id: string;
  /** Compte de démonstration : son rôle vient du compte et ne se modifie pas ici. */
  demo?: boolean;
  matricule: string;
  firstName: string;
  lastName: string;
  email: string;
  role: Role | null;
  status: CollaboratorStatus;
  /** Dates ISO (AAAA-MM-JJ) ou chaîne vide. */
  entryDate: string;
  exitDate: string;
};

/** Prochain matricule libre, à la suite du plus grand déjà attribué. */
export const nextMatricule = (collaborators: readonly Pick<Collaborator, "matricule">[]) =>
  String(collaborators.reduce((max, c) => Math.max(max, Number(c.matricule) || 0), 0) + 1).padStart(4, "0");

/** Compte inactif dont la date de sortie est déjà passée : peut être réouvert. */
export const canReopen = (c: Pick<Collaborator, "status" | "exitDate">) =>
  c.status === "inactif" && Boolean(c.exitDate) && c.exitDate <= today();

/* ---------- contacts ---------- */

export type Contact = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  /** Un contact rattaché à un dossier actif ne peut pas être supprimé. */
  deletable: boolean;
};

export const formatPhone = (p: string) => p.replace(/(\d{2})(?=\d)/g, "$1 ");
export const contactName = (c: Pick<Contact, "firstName" | "lastName">) => `${c.firstName} ${c.lastName.toUpperCase()}`;
