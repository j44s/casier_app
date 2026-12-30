import { foldText } from "@casier/core/text";
/*
 * Banques, connexions et comptes de l'entreprise. Une connexion relie l'entreprise à une banque par l'agrégateur
 * (Bridge, simulé dans la maquette) ; elle apporte un ou plusieurs comptes. Module pur.
 */

export interface Bank {
  id: string;
  name: string;
  /** Couleur de la pastille (initiales) : pas de logo de marque dans la maquette. */
  color: string;
}

/** Catalogue proposé à la connexion (recherche par nom). */
const BANK_CATALOG: readonly Bank[] = [
  { id: "demo", name: "Demo bank", color: "oklch(0.62 0.17 150)" },
  { id: "revolut", name: "Revolut Business", color: "oklch(0.3 0.02 260)" },
  { id: "qonto", name: "Qonto", color: "oklch(0.35 0.05 280)" },
  { id: "shine", name: "Shine", color: "oklch(0.7 0.14 230)" },
  { id: "bnp", name: "BNP Paribas", color: "oklch(0.55 0.13 160)" },
  { id: "sg", name: "Société Générale", color: "oklch(0.55 0.2 25)" },
  { id: "lcl", name: "LCL", color: "oklch(0.5 0.15 255)" },
  { id: "ca-centre-est", name: "Crédit Agricole Centre-Est", color: "oklch(0.55 0.12 175)" },
  { id: "ca-ille-et-vilaine", name: "Crédit Agricole Ille-et-Vilaine", color: "oklch(0.55 0.12 175)" },
  { id: "ca-alsace-vosges", name: "Crédit Agricole Alsace Vosges", color: "oklch(0.55 0.12 175)" },
  { id: "cm", name: "Crédit Mutuel", color: "oklch(0.5 0.16 255)" },
  { id: "cic", name: "CIC", color: "oklch(0.45 0.14 250)" },
  { id: "bp-rives-de-paris", name: "Banque Populaire Rives de Paris", color: "oklch(0.45 0.15 260)" },
  { id: "bp-occitane", name: "Banque Populaire Occitane", color: "oklch(0.45 0.15 260)" },
  { id: "ce", name: "Caisse d’Épargne", color: "oklch(0.55 0.18 25)" },
  { id: "lbp", name: "La Banque Postale", color: "oklch(0.75 0.15 85)" },
  { id: "hsbc", name: "HSBC", color: "oklch(0.55 0.21 27)" },
  { id: "boursorama", name: "BoursoBank", color: "oklch(0.6 0.2 350)" },
  { id: "memo", name: "Memo Bank", color: "oklch(0.4 0.08 200)" },
];

export const bankById = (id: string) => BANK_CATALOG.find((b) => b.id === id);

/** Initiales affichées dans la pastille d'une banque. */
export const bankInitials = (name: string) =>
  name
    .split(/[\s-]+/)
    .filter((w) => /^[A-Za-zÀ-ÿ]/.test(w) && w.length > 2)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || name.slice(0, 2).toUpperCase();

/** Banques dont le nom contient tous les mots de la recherche (accents ignorés). */
export function searchBanks(query: string, catalog: readonly Bank[] = BANK_CATALOG): Bank[] {
  const words = foldText(query).split(/\s+/).filter(Boolean);
  return catalog.filter((b) => words.every((w) => foldText(b.name).includes(w)));
}

export type ConnectionStatus = "synced" | "reconnect" | "error";

export interface BankConnection {
  id: string;
  bankId: string;
  /** Synchronisation automatique des comptes (relève quotidienne). */
  sync: boolean;
  status: ConnectionStatus;
  /** Dernière synchronisation (ISO). */
  lastSync: string;
}

type AccountKind = "courant" | "epargne" | "carte";

export interface BankAccount {
  id: string;
  connectionId: string;
  name: string;
  kind: AccountKind;
  /** Code ISO 4217. */
  currency: string;
  /** Solde à la dernière synchronisation. */
  balance: number;
  /** Quatre derniers caractères de l'IBAN (ou du numéro de carte). */
  last4: string;
  /** Carte à débit différé : compte débité. */
  debitAccountId?: string;
}

/** Comptes qui peuvent émettre un virement (pas les cartes), en euros. */
export const payableAccounts = (accounts: readonly BankAccount[]) =>
  accounts.filter((a) => a.kind !== "carte" && a.currency === "EUR");
