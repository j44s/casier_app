/*
 * Persistance du trousseau (maquette) : enregistré dans le navigateur, un par compte, en clair.
 * Un vrai coffre chiffrerait les mots de passe côté client avec une clé dérivée du code de sécurité.
 */
import { createLocalStore, storeFamily } from "@casier/core/store";

import type { VaultEntry } from "../domain/entry";
import { seedEntries } from "./demo-data";

/**
 * Entrées du trousseau d'un compte : `null` côté serveur (tant que le navigateur n'a pas été lu) ; au premier accès,
 * le trousseau de démonstration est créé et enregistré.
 */
export const entriesOf = storeFamily((accountId: string) =>
  createLocalStore<VaultEntry[] | null>({
    key: `casier.trousseau.entries.${accountId}`,
    initial: null,
    seed: () => seedEntries(accountId),
    parse: (stored) => (Array.isArray(stored) ? (stored as VaultEntry[]) : seedEntries(accountId)),
  }),
);
