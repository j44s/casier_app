/** Connexion : étapes du parcours et validation de l'identifiant. */
import { isValidEmail } from "@casier/core/validation";

/** Étapes du parcours de connexion, dans l'ordre (titre et sous-titre traduits : `steps.<étape>`). */
const LOGIN_STEPS = ["identifier", "environment", "role", "password"] as const;
export type LoginStep = (typeof LOGIN_STEPS)[number];

/** Étapes affichées : « role » seulement pour une personne qui a plusieurs rôles (connu après l'identifiant). */
export const loginSteps = (severalRoles: boolean): readonly LoginStep[] =>
  severalRoles ? LOGIN_STEPS : LOGIN_STEPS.filter((s) => s !== "role");

const LOGIN_RE = /^[A-Za-z0-9]{6}$/;

/** Accepte une adresse e-mail ou un identifiant de 6 caractères alphanumériques. */
export const isValidIdentifier = (value: string) => isValidEmail(value) || LOGIN_RE.test(value);
