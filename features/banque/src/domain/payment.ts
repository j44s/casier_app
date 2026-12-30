/*
 * Paiement d'une facture : déclaration manuelle (paiement fait ailleurs) ou virement initié par Bridge. Le module ne
 * connaît pas les documents : il reçoit un résumé de la facture (`InvoiceSummary`) et produit un `PaymentRecord`,
 * que l'écran des fichiers enregistre (et que son serveur revérifie avec `parsePaymentRecord`). Module pur.
 */

import { amountError, formatAmountInput, parseAmount } from "@casier/core/amount";
import { isIsoDate } from "@casier/core/validation";

import { round2 } from "./transaction";

export const PAYMENT_MEANS = ["virement", "prelevement", "cheque", "especes", "tip", "carte", "lettre-change"] as const;
export type PaymentMeans = (typeof PAYMENT_MEANS)[number];

const isPaymentMeans = (v: unknown): v is PaymentMeans => PAYMENT_MEANS.includes(v as PaymentMeans);

/** Ce que le panneau de paiement sait de la facture. Montants TTC en euros, dates AAAA-MM-JJ. */
export interface InvoiceSummary {
  id: string;
  name: string;
  /** Tiers (fournisseur ou client). */
  party: string;
  number?: string;
  total: number;
  /** Déjà payé (somme des paiements enregistrés). */
  paid: number;
  issuedAt?: string;
  dueAt?: string;
  /**
   * Sens du règlement : `payable` (facture fournisseur, on paie) ou `receivable` (facture client, on encaisse :
   * les libellés parlent d'encaissement). `payable` par défaut.
   */
  direction?: Direction;
}

type Direction = "payable" | "receivable";

/** Contexte i18next des libellés qui changent avec le sens (`clé_receivable`). */
export const directionContext = (s: Pick<InvoiceSummary, "direction">) =>
  s.direction === "receivable" ? "receivable" : undefined;

export const remainingOf = (s: Pick<InvoiceSummary, "total" | "paid">) => Math.max(0, round2(s.total - s.paid));

export const COMMENT_MAX = 255;
export const MOTIF_MAX = 50;

/** Paiement enregistré sur une facture. */
export interface PaymentRecord {
  date: string;
  amount: number;
  means: PaymentMeans;
  via: "manual" | "bridge";
  comment?: string;
}

/** Motif du virement, visible par le bénéficiaire : « n° fournisseur ». */
export const motifOf = (s: Pick<InvoiceSummary, "number" | "party">) =>
  `${s.number ?? ""} ${s.party}`.trim().slice(0, MOTIF_MAX);

/* ---------- déclaration manuelle ---------- */

export interface ManualDraft {
  date: string;
  amount: string;
  means: PaymentMeans | "";
  comment: string;
}

export type ManualError = "required" | "invalid" | "zero" | "tooHigh" | "future" | "tooLong";
type ManualErrors = Partial<Record<keyof ManualDraft, ManualError>>;

export const manualDraft = (s: InvoiceSummary, today: string): ManualDraft => ({
  date: today,
  amount: formatAmountInput(remainingOf(s)),
  means: "",
  comment: "",
});

export function validateManual(d: ManualDraft, remaining: number, today: string): ManualErrors {
  const e: ManualErrors = {};
  if (!d.date) e.date = "required";
  else if (d.date > today) e.date = "future";
  // Règles communes des montants (@casier/core/amount) : obligatoire, positif, au plus le reste à payer.
  const amount = amountError(d.amount, { required: true, positive: true, max: remaining });
  if (amount && amount !== "tooLow") e.amount = amount;
  if (!d.means) e.means = "required";
  if (d.comment.length > COMMENT_MAX) e.comment = "tooLong";
  return e;
}

export function toManualRecord(d: ManualDraft): PaymentRecord {
  const comment = d.comment.trim();
  return {
    date: d.date,
    amount: parseAmount(d.amount)!,
    means: d.means as PaymentMeans,
    via: "manual",
    ...(comment && { comment }),
  };
}

/**
 * Vérifie un paiement reçu par l'API, pour une facture dont il reste `remaining` à payer. Lève une erreur dont le
 * message est un identifiant (`amount`, `date`…).
 */
export function parsePaymentRecord(raw: unknown, remaining: number, today: string): PaymentRecord {
  const r = (raw ?? {}) as Partial<Record<keyof PaymentRecord, unknown>>;
  const date = typeof r.date === "string" && isIsoDate(r.date) ? r.date : null;
  if (!date || date > today) throw new Error("date");
  const amount = typeof r.amount === "number" && Number.isFinite(r.amount) ? round2(r.amount) : NaN;
  if (!(amount > 0) || amount > remaining + 0.001) throw new Error("amount");
  if (!isPaymentMeans(r.means)) throw new Error("means");
  if (r.via !== "manual" && r.via !== "bridge") throw new Error("via");
  const comment = typeof r.comment === "string" ? r.comment.trim().slice(0, COMMENT_MAX) : "";
  return { date, amount, means: r.means, via: r.via, ...(comment && { comment }) };
}
