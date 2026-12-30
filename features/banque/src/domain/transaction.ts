import { localDay } from "@casier/core/dates";
import { foldText } from "@casier/core/text";
/*
 * Transactions d'un compte : filtres, regroupement par jour, flux du mois, historique du solde et lecture des
 * libellés bancaires (« PAIEMENT PAR CARTE 22/08 61 MAD COURS 0.09361 MCDONALD S » → marchand, devise d'origine).
 * Module pur.
 */

const TRANSACTION_MEANS = ["carte", "virement", "prelevement", "cheque", "especes", "frais"] as const;
export type TransactionMeans = (typeof TRANSACTION_MEANS)[number];

const CATEGORIES = [
  "restaurant",
  "transport",
  "carburant",
  "fournisseur",
  "client",
  "salaires",
  "impots",
  "abonnement",
  "banque",
  "autre",
] as const;
export type Category = (typeof CATEGORIES)[number];

/** Justificatif rapproché (un document du casier). */
export interface TransactionMatch {
  documentId?: string;
  name: string;
}

export interface Transaction {
  id: string;
  accountId: string;
  /** AAAA-MM-JJ. */
  date: string;
  /** Libellé brut de la banque. */
  label: string;
  /** Négatif pour un débit, dans la devise du compte. */
  amount: number;
  means: TransactionMeans;
  category: Category;
  /** Montant d'origine d'un paiement en devise. */
  original?: { amount: number; currency: string };
  match?: TransactionMatch;
  note?: string;
}

const titleCase = (s: string) =>
  s
    .toLowerCase()
    .replace(/(^|[\s'’-])(\p{L})/gu, (_, sep: string, c: string) => sep + c.toUpperCase())
    .replace(/\s+/g, " ")
    .trim();

/**
 * Marchand ou contrepartie lisible, tiré du libellé brut : préfixes bancaires, dates, montants en devise et cours
 * retirés. Ce qui reste est mis en casse de titre.
 */
export function merchantOf(label: string): string {
  const cleaned = label
    .replace(
      /^(PAIEMENT PAR CARTE|PAIEMENT CB|CB|PRLV SEPA|PRELEVEMENT|VIR(EMENT)?( SEPA)?( RECU| EMIS)?( DE| A)?)\s+/i,
      "",
    )
    .replace(/\b\d{2}\/\d{2}(\/\d{2,4})?\b/g, " ")
    .replace(/\b\d+([.,]\d+)?\s+[A-Z]{3}\s+COURS\s+\d+([.,]\d+)?/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return titleCase(cleaned || label);
}

export type Direction = "all" | "debit" | "credit";

export interface TransactionFilters {
  direction: Direction;
  query: string;
  /** AAAA-MM-JJ, bornes incluses ; "" = sans borne. */
  from: string;
  to: string;
  /** Montant absolu minimal / maximal ; undefined = sans borne. */
  min?: number;
  max?: number;
  /** Seulement les transactions sans justificatif. */
  unmatched: boolean;
  /** Compte choisi ; undefined = tous. */
  accountId?: string;
}

export const NO_FILTERS: TransactionFilters = { direction: "all", query: "", from: "", to: "", unmatched: false };

export function filterTransactions(list: readonly Transaction[], f: TransactionFilters): Transaction[] {
  const q = foldText(f.query.trim());
  return list.filter((t) => {
    if (f.accountId && t.accountId !== f.accountId) return false;
    if (f.direction === "debit" && t.amount >= 0) return false;
    if (f.direction === "credit" && t.amount < 0) return false;
    if (f.from && t.date < f.from) return false;
    if (f.to && t.date > f.to) return false;
    const abs = Math.abs(t.amount);
    if (f.min !== undefined && abs < f.min) return false;
    if (f.max !== undefined && abs > f.max) return false;
    if (f.unmatched && t.match) return false;
    if (q && !foldText(`${t.label} ${merchantOf(t.label)} ${t.note ?? ""} ${t.match?.name ?? ""}`).includes(q))
      return false;
    return true;
  });
}

export const activeFilterCount = (f: TransactionFilters) =>
  [
    f.direction !== "all",
    f.query.trim(),
    f.from || f.to,
    f.min !== undefined || f.max !== undefined,
    f.unmatched,
  ].filter(Boolean).length;

/** Colonnes triables du tableau des transactions. */
export type TransactionSort = { key: "date" | "amount"; dir: "asc" | "desc" };
export const DEFAULT_SORT: TransactionSort = { key: "date", dir: "desc" };

/** Transactions triées (par défaut : de la plus récente à la plus ancienne ; montant signé, débits d'abord en croissant). */
export function sortTransactions(list: readonly Transaction[], sort: TransactionSort = DEFAULT_SORT): Transaction[] {
  const sign = sort.dir === "asc" ? 1 : -1;
  return [...list].sort(
    (a, b) =>
      sign * (sort.key === "date" ? a.date.localeCompare(b.date) : a.amount - b.amount) ||
      b.date.localeCompare(a.date) ||
      a.id.localeCompare(b.id),
  );
}

export const round2 = (n: number) => Math.round(n * 100) / 100;

/** Entrées et sorties de la période (AAAA-MM-JJ, bornes incluses). */
export function flows(list: readonly Transaction[], from: string, to: string) {
  let income = 0;
  let spending = 0;
  for (const t of list) {
    if (t.date < from || t.date > to) continue;
    if (t.amount >= 0) income += t.amount;
    else spending += t.amount;
  }
  return { income: round2(income), spending: round2(spending) };
}

/**
 * Solde de chaque jour des `days` derniers jours (le dernier = aujourd'hui = `balance`), recalculé en remontant les
 * transactions du compte.
 */
export function balanceHistory(balance: number, list: readonly Transaction[], today: string, days = 30): number[] {
  const out: number[] = [];
  let current = balance;
  const d = new Date(`${today}T12:00:00`);
  for (let i = 0; i < days; i++) {
    out.unshift(round2(current));
    const day = localDay(d);
    for (const t of list) if (t.date === day) current -= t.amount;
    d.setDate(d.getDate() - 1);
  }
  return out;
}
