/*
 * Persistance (maquette) : les factures fournisseurs de chaque entreprise dans le navigateur. Lecture seule pour
 * l'instant (pas de rédaction ici : une facture d'achat vient d'un dépôt de fichier, hors périmètre). Seul fichier à
 * remplacer pour brancher une vraie API (voir README, « Migration »).
 */
import { createLocalStore, storeFamily } from "@casier/core/store";

import type { PurchaseInvoice } from "../domain/purchase-invoice";
import { demoPurchaseInvoices } from "./demo-data";

export const purchaseInvoicesOf = storeFamily((companyId: string) =>
  createLocalStore<PurchaseInvoice[]>({
    key: `casier.achats.factures.v1.${companyId}`,
    initial: [],
    seed: demoPurchaseInvoices,
    parse: (stored) => (Array.isArray(stored) ? (stored as PurchaseInvoice[]) : []),
  }),
);
