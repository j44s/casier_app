/*
 * Règles de saisie, normalisation et validation partagées entre tous les écrans (et le serveur).
 * Pur : aucune dépendance React, Next ou navigateur.
 */

/* ---------- normalisation (caractères acceptés) ---------- */

/** Ne conserve que les chiffres (`0-9`). */
export const digitsOnly = (value: string) => value.replace(/\D/g, "");

/** Supprime tous les espaces. */
export const stripWhitespace = (value: string) => value.replace(/\s+/g, "");

/* ---------- identifiants et coordonnées ---------- */

/** Adresse e-mail : volontairement simple (un « @ » et un domaine avec un point). */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const isValidEmail = (value: string) => EMAIL_RE.test(value);

/** Code postal français : cinq chiffres (espaces autour ignorés). */
export const isFrenchPostalCode = (value: string) => /^\d{5}$/.test(value.trim());

/** Téléphone souple (international ou français, chiffres, espaces, points ou tirets). */
export const isValidPhone = (value: string) => /^\+?[0-9][0-9 .-]{7,19}$/.test(value.trim());

/** Téléphone français strict (`0X…` ou `+33 X…`). */
export const isFrenchPhone = (value: string) => /^(?:\+33\s?|0)[1-9](?:[\s.-]?\d{2}){4}$/.test(value.trim());

/* ---------- identifiants légaux et bancaires ---------- */

/** SIREN (9 chiffres) ou SIRET (14 chiffres), sans espaces. */
export const isSirenOrSiret = (value: string) => /^(\d{9}|\d{14})$/.test(stripWhitespace(value));

/** Numéro de TVA intracommunautaire français (`FR` + clé 2 car. + SIREN 9 chiffres). */
export const isFrenchVat = (value: string) => /^FR[0-9A-Z]{2}\d{9}$/.test(stripWhitespace(value).toUpperCase());

/** Numéro de TVA intracommunautaire européen (code pays 2 lettres + 2 à 13 car. alphanumériques). */
export const isEuVat = (value: string) => /^[A-Z]{2}[0-9A-Z]{2,13}$/.test(stripWhitespace(value).toUpperCase());

/** Code NAF / APE (`XX.XXA`). */
export const isNafCode = (value: string) => /^\d{2}\.\d{2}[A-Z]$/.test(value.trim().toUpperCase());

/** Code BIC / SWIFT (8 ou 11 caractères alphanumériques). */
export const isBic = (value: string) =>
  /^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(stripWhitespace(value).toUpperCase());

/* ---------- dates ---------- */

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Vérifie qu'une chaîne correspond à une date calendrier `YYYY-MM-DD` valide. */
export const isIsoDate = (value: string | null | undefined): value is string =>
  Boolean(value && ISO_DATE_RE.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)));
