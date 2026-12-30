/*
 * Formatage d'affichage et de saisie des champs partagés (SIRET/SIREN, téléphone…).
 * Pur : aucune dépendance React, Next ou navigateur.
 * Les formatages liés à un domaine complet restent dans leur fichier dédié (`amount.ts`, `iban.ts`, `dates.ts`).
 */
import { stripWhitespace } from "./validation";

/** « 79338444700017 » → « 793 384 447 00017 » ; SIREN : « 793 384 447 ». */
export const formatSiret = (value: string) => {
  const clean = stripWhitespace(value);
  if (clean.length === 14) return `${clean.slice(0, 3)} ${clean.slice(3, 6)} ${clean.slice(6, 9)} ${clean.slice(9)}`;
  if (clean.length === 9) return `${clean.slice(0, 3)} ${clean.slice(3, 6)} ${clean.slice(6)}`;
  return value;
};

/** Groupe les chiffres d'un numéro de téléphone par paires (« 0612345678 » → « 06 12 34 56 78 »). */
export const formatPhone = (value: string) => value.replace(/(\d{2})(?=\d)/g, "$1 ");
