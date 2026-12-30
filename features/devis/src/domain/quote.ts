import type { SalesDocument } from "@casier/facturier/domain/sales-document";

import type { QuoteConditions } from "./quote-conditions";
import { foldText } from "@casier/core/text";

/**
 * Devis : états, filtres et changements d'état. Pur : la date du jour (`today`, AAAA-MM-JJ) est passée en paramètre.
 * L'en-tête sert à la liste ; le contenu (émetteur, client, lignes, conditions) est rédigé avec le facturier.
 */

/** État enregistré. « Expiré » n'est jamais enregistré : il se déduit de la date de validité (`quoteState`). */
type QuoteStatus = "draft" | "pending" | "accepted" | "refused";
export type QuoteState = QuoteStatus | "expired";

export type Quote = {
  id: string;
  /** Numéro du devis (« D-2026-004 ») ; vide pour un brouillon. */
  number: string;
  clientId: string;
  /** Date d'émission, AAAA-MM-JJ. */
  issuedOn: string;
  /** Fin de validité, AAAA-MM-JJ. */
  validUntil: string;
  /** Montant TTC en centimes. */
  grossCents: number;
  status: QuoteStatus;
  /** Envoi au client (ISO), `null` : pas encore envoyé. */
  sentAt: string | null;
  /** Document rédigé avec le facturier ; absent pour les devis de démonstration. */
  content?: SalesDocument<QuoteConditions>;
};

/** Un devis en cours dont la validité est passée est « expiré ». */
export const quoteState = (q: Quote, today: string): QuoteState =>
  q.status === "pending" && q.validUntil < today ? "expired" : q.status;

/** Filtres par état, dans l'ordre de la barre (les brouillons ont leur propre bouton). */
export const STATE_FILTERS = ["all", "pending", "accepted", "refused", "expired"] as const;
type StateFilter = (typeof STATE_FILTERS)[number];

export type QuoteFilters = {
  state: StateFilter;
  /** Brouillons seulement (et alors aucun autre état). */
  drafts: boolean;
  query: string;
  unsentOnly: boolean;
};

export const NO_FILTERS: QuoteFilters = { state: "all", drafts: false, query: "", unsentOnly: false };

/** Devis visibles, du plus récent au plus ancien. `clientName` : nom affiché du client (recherche). */
export function filterQuotes(
  quotes: readonly Quote[],
  f: QuoteFilters,
  today: string,
  clientName: (clientId: string) => string,
): Quote[] {
  const q = foldText(f.query.trim());
  return quotes
    .filter((quote) => {
      const state = quoteState(quote, today);
      if (f.drafts ? state !== "draft" : state === "draft") return false;
      if (!f.drafts && f.state !== "all" && state !== f.state) return false;
      if (f.unsentOnly && quote.sentAt) return false;
      return !q || foldText(`${quote.number} ${clientName(quote.clientId)}`).includes(q);
    })
    .sort((a, b) => b.issuedOn.localeCompare(a.issuedOn) || b.number.localeCompare(a.number));
}

/** Nombre de devis par état (compteurs de la barre). */
export function countByState(quotes: readonly Quote[], today: string): Record<QuoteState, number> {
  const counts: Record<QuoteState, number> = { draft: 0, pending: 0, accepted: 0, refused: 0, expired: 0 };
  for (const q of quotes) counts[quoteState(q, today)]++;
  return counts;
}

/** Le client peut encore répondre : devis en cours, même expiré (un accord tardif reste possible). */
export const canAnswer = (q: Quote) => q.status === "pending";
