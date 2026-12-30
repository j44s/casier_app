/*
 * Persistance (maquette) : les dispositions de l'accueil de chaque compte, dans le navigateur. Seul fichier à
 * remplacer pour les enregistrer côté serveur (préférences de l'utilisateur).
 */
import { createLocalStore, storeFamily } from "@casier/core/store";

/**
 * Dispositions enregistrées, telles quelles (`null` : rien d'enregistré) : un objet par nombre de colonnes
 * (`{ "12": [...], "4": [...] }`), ou l'ancien format (une liste, pour 12 colonnes). Seule la forme est vérifiée ici :
 * la remise d'aplomb, qui dépend du registre des widgets, est faite par `useHomeLayout`.
 */
export const homeLayoutOf = storeFamily((accountId: string) =>
  createLocalStore<unknown>({
    // Clé changée avec le passage aux lignes de 8 px : une disposition en lignes de 80 px ne serait plus lisible.
    key: `casier.accueil.disposition.${accountId}`,
    initial: null,
    parse: (stored) => (stored && typeof stored === "object" ? stored : null),
  }),
);
