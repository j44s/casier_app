/*
 * Persistance de la double authentification (maquette) : enregistrée dans le navigateur, par compte.
 * La clé `casier.2fa.<compte>` est volontairement exclue de l'export des données personnelles (codes de secours).
 */
import { createLocalStore, storeFamily } from "@casier/core/store";

import type { TwoFactorState } from "../domain/two-factor";

/** État 2FA d'un compte : `null` si désactivée (rien d'enregistré). */
export const twoFactorOf = storeFamily((accountId: string) =>
  createLocalStore<TwoFactorState | null>({ key: `casier.2fa.${accountId}`, initial: null }),
);
