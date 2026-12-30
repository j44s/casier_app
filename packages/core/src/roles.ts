import { DEFAULT_LOCALE, type Locale, translator } from "./i18n";

/** Rôles des comptes : ils déterminent les écrans et les espaces accessibles. */
export const ROLES = [
  { value: "mainteneur", label: "Mainteneur" },
  { value: "collaborateur", label: "Collaborateur" },
  { value: "adherent", label: "Adhérent" },
  { value: "invite", label: "Invité" },
] as const;
export type Role = (typeof ROLES)[number]["value"];
/** Nom du rôle dans la langue voulue (français par défaut, ADR 0009). */
export const roleLabel = (role: Role, locale: Locale = DEFAULT_LOCALE) => translator(locale)(`roles.${role}`);

/**
 * Accès à l'espace utilisateur (menu « Paramètres » de l'avatar : profil, notifications, réglages…).
 * Un invité n'y a pas accès : il ne voit que les fichiers de l'espace entreprise.
 */
export const hasUserSpace = (role: Role) => role !== "invite";

/** Accès à l'accueil (`/`). Un invité n'y a pas accès : il arrive directement sur les fichiers. */
export const hasHome = (role: Role) => role !== "invite";

/**
 * Mainteneur : tous les droits, sans plafond (outils du cabinet, services réservés à d'autres rôles comme les comptes
 * bancaires, espace privé des fichiers). Réservé à l'équipe qui maintient l'application.
 */
export const isMaintainer = (role: Role) => role === "mainteneur";

/** Membre du cabinet (ou mainteneur) : accès aux écrans de gestion (actualités, administration, suivi des ouvertures). */
export const isStaff = (role: Role) => role === "collaborateur" || isMaintainer(role);
