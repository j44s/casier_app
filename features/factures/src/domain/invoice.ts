import type { SalesDocument } from "@casier/facturier/domain/sales-document";

import type { CreditConditions } from "./credit-conditions";
import type { InvoiceConditions } from "./invoice-conditions";
import { foldText } from "@casier/core/text";

/**
 * Factures de vente et avoirs : états, filtres et encaissement. Pur : la date du jour est passée en paramètre.
 * L'en-tête sert à la liste ; le contenu est rédigé avec le facturier (`content` ou `creditContent`).
 */

type InvoiceKind = "invoice" | "credit";
export type InvoiceStatus = "draft" | "pending" | "paid" | "refused";

export type Invoice = {
  id: string;
  /** Facture, ou avoir (montant à rendre au client). */
  kind: InvoiceKind;
  /** Numéro (« F-2026-012 », « AV-2026-001 ») ; vide pour un brouillon. */
  number: string;
  clientId: string;
  /** Date de la facture, AAAA-MM-JJ. */
  issuedOn: string;
  /** Montant TTC en centimes, toujours positif (un avoir s'affiche en négatif). */
  grossCents: number;
  status: InvoiceStatus;
  /** Envoi au client (ISO), `null` : pas encore envoyée. */
  sentAt: string | null;
  /** Jour de l'encaissement (AAAA-MM-JJ), `null` tant qu'elle n'est pas encaissée. */
  paidOn: string | null;
  /** Échéance (AAAA-MM-JJ) d'une facture rédigée avec le facturier. */
  dueOn?: string;
  /** Avoir : facture qu'il rectifie. */
  originInvoiceId?: string;
  /** Document d'une facture rédigée avec le facturier (absent pour les démonstrations). */
  content?: SalesDocument<InvoiceConditions>;
  /** Document d'un avoir rédigé avec le facturier. */
  creditContent?: SalesDocument<CreditConditions>;
};

/** Montant signé : négatif pour un avoir. */
export const signedCents = (i: Invoice) => (i.kind === "credit" ? -i.grossCents : i.grossCents);

/** Filtres par état, dans l'ordre de la barre (les brouillons ont leur propre bouton). */
export const STATE_FILTERS = ["all", "pending", "paid", "refused"] as const;
export type StateFilter = (typeof STATE_FILTERS)[number];

export type InvoiceFilters = {
  state: StateFilter;
  drafts: boolean;
  query: string;
  /** Période de la date de facture (AAAA-MM-JJ, bornes incluses ; « » : ouverte). */
  from: string;
  to: string;
  /** Montant TTC minimal et maximal, en écriture canonique (« 100,00 » ; « » : sans borne). */
  min: string;
  max: string;
};

export const NO_FILTERS: InvoiceFilters = {
  state: "all",
  drafts: false,
  query: "",
  from: "",
  to: "",
  min: "",
  max: "",
};

/**
 * Factures visibles (sans tri : la liste trie par colonne). `clientName` : nom du client (recherche) ;
 * `toCents` : lecture d'un montant saisi (« » ou invalide → `null`).
 */
export function filterInvoices(
  invoices: readonly Invoice[],
  f: InvoiceFilters,
  clientName: (clientId: string) => string,
  toCents: (text: string) => number | null,
): Invoice[] {
  const q = foldText(f.query.trim());
  const min = toCents(f.min);
  const max = toCents(f.max);
  return invoices.filter((i) => {
    if (f.drafts ? i.status !== "draft" : i.status === "draft") return false;
    if (!f.drafts && f.state !== "all" && i.status !== f.state) return false;
    if ((f.from && i.issuedOn < f.from) || (f.to && i.issuedOn > f.to)) return false;
    if ((min !== null && i.grossCents < min) || (max !== null && i.grossCents > max)) return false;
    return !q || foldText(`${i.number} ${clientName(i.clientId)}`).includes(q);
  });
}

/** Nombre de factures par état (compteurs de la barre). */
export function countByStatus(invoices: readonly Invoice[]): Record<InvoiceStatus, number> {
  const counts: Record<InvoiceStatus, number> = { draft: 0, pending: 0, paid: 0, refused: 0 };
  for (const i of invoices) counts[i.status]++;
  return counts;
}

/** Total TTC signé des factures (sélection, résultats filtrés). */
export const totalCents = (invoices: readonly Invoice[]) => invoices.reduce((sum, i) => sum + signedCents(i), 0);

/** Encaissement d'une facture à encaisser ; les autres restent telles quelles. */
export const markPaid = (i: Invoice, today: string): Invoice =>
  i.status === "pending" ? { ...i, status: "paid", paidOn: today } : i;
