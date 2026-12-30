/*
 * Persistance des paramètres d'entreprise (maquette) : une entrée du navigateur par entreprise.
 * Seul fichier à remplacer pour brancher une vraie API (voir README, « Migration ») : les hooks de application/ ne
 * connaissent que l'interface Store et les fonctions ci-dessous.
 */
import { createLocalStore, storeFamily } from "@casier/core/store";

import type { CompanySettings } from "../domain/company";
import { printerToken, seedSettings } from "./demo-data";

/**
 * Paramètres d'une entreprise. `null` côté serveur ; au premier accès dans le navigateur, les paramètres de départ
 * sont créés et enregistrés tout de suite (le jeton d'imprimante, aléatoire, reste ainsi stable).
 */
export const settingsOf = storeFamily((companyId: string) =>
  createLocalStore<CompanySettings | null>({
    key: `casier.entreprise.${companyId}`,
    initial: null,
    seed: () => seedSettings(companyId),
  }),
);

/** Nouveau jeton d'adresse d'imprimante virtuelle (généré par le serveur dans le produit). */
export const newPrinterToken = printerToken;
