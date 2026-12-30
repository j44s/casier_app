/*
 * Persistance (maquette) : la copie de travail d'un document en cours de rédaction, enregistrée à chaque frappe pour
 * pouvoir quitter et revenir. Une par entreprise, type de document et document d'origine (« nouveau » ou l'identifiant
 * du brouillon rouvert). Le document lui-même est enregistré par son module (`@casier/devis`, `@casier/factures`).
 * v2 : moyen de paiement unique, adresse de livraison détaillée et nature des lignes (copies v1 abandonnées).
 */
import { createLocalStore, storeFamily } from "@casier/core/store";

import type { SalesDocument } from "../domain/sales-document";

export const workingCopyOf = storeFamily((key: string) =>
  createLocalStore<SalesDocument<unknown> | null>({
    key: `casier.facturier.v2.${key}`,
    initial: null,
    parse: (stored) =>
      stored && typeof stored === "object" && Array.isArray((stored as SalesDocument<unknown>).lines)
        ? (stored as SalesDocument<unknown>)
        : null,
  }),
);
