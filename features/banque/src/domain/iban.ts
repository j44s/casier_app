import { foldText } from "@casier/core/text";
/* IBAN des fournisseurs. Saisie, contrôle, format et masque d'un IBAN : `@casier/core/iban`. Module pur. */

/** IBAN enregistré pour un tiers (fournisseur), retrouvé par son nom. */
export interface SupplierIban {
  id: string;
  party: string;
  iban: string;
  addedAt: string;
}

const key = (s: string) => foldText(s).trim();

export const ibanOf = (list: readonly SupplierIban[], party: string) => list.find((i) => key(i.party) === key(party));
