import { vatPercent } from "@casier/articles/domain/article";
import { centsToAmountInput } from "@casier/core/amount";
import { type Customer, type Emitter, newLine, type SalesDocument } from "@casier/facturier/domain/sales-document";

import type { Invoice } from "./invoice";
import {
  defaultInvoiceConditions,
  type InvoiceConditionIssue,
  type InvoiceConditions,
  invoiceConditionIssues,
  invoiceConditionsFrom,
} from "./invoice-conditions";

/**
 * Conditions d'un avoir (facturier, ADR 0014) : celles d'une facture (échéance, moyen de paiement, déjà payé,
 * échéancier, livraison, pénalités, mention), plus la facture d'origine (obligatoire), le motif et le règlement
 * (remboursement, ou déduction sur une prochaine facture). Pur.
 */

export const CREDIT_REASONS = ["retour", "remise", "erreur", "annulation", "autre"] as const;
type CreditReason = (typeof CREDIT_REASONS)[number];

export const SETTLEMENTS = ["remboursement", "deduction"] as const;
type Settlement = (typeof SETTLEMENTS)[number];

export const REASON_DETAIL_MAX = 250;

export type CreditConditions = InvoiceConditions & {
  /** Facture rectifiée (identifiant) et son numéro, repris sur l'avoir. */
  originInvoiceId: string;
  originNumber: string;
  reason: CreditReason;
  reasonDetail: string;
  settlement: Settlement;
};

export const defaultCreditConditions = (latePenalty: string): CreditConditions => ({
  ...defaultInvoiceConditions(latePenalty),
  originInvoiceId: "",
  originNumber: "",
  reason: "retour",
  reasonDetail: "",
  settlement: "remboursement",
});

/**
 * Conditions enregistrées, remises à la forme actuelle : celles de la facture (`invoiceConditionsFrom`), et l'ancien
 * moyen de remboursement (`refundMethod`) devenu le moyen de paiement.
 */
export function creditConditionsFrom(raw: unknown): CreditConditions {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<CreditConditions> & { refundMethod?: unknown };
  const { refundMethod, ...rest } = r;
  return {
    ...defaultCreditConditions(""),
    ...rest,
    ...invoiceConditionsFrom({ paymentMethod: refundMethod, ...rest }),
    originInvoiceId: r.originInvoiceId ?? "",
    originNumber: r.originNumber ?? "",
    reason: r.reason ?? "retour",
    reasonDetail: r.reasonDetail ?? "",
    settlement: r.settlement ?? "remboursement",
  };
}

type CreditConditionIssue = InvoiceConditionIssue | "origin" | "reasonDetail";

/** Ce qui manque ou ne va pas : les contrôles de la facture, la facture d'origine, la précision d'un motif « autre ». */
export function creditConditionIssues(
  c: CreditConditions,
  emitter: Emitter,
  issuedOn: string,
  grossCents: number,
): CreditConditionIssue[] {
  const issues: CreditConditionIssue[] = invoiceConditionIssues(c, emitter, issuedOn, grossCents);
  if (!c.originInvoiceId) issues.push("origin");
  if (c.reason === "autre" && !c.reasonDetail.trim()) issues.push("reasonDetail");
  return issues;
}

/**
 * Avoir prérempli depuis la facture qu'il rectifie : client, lignes (nouveaux identifiants) et remise de la facture
 * rédigée avec le facturier ; pour une facture sans contenu (démonstration), une ligne libre `fallbackLabel` du
 * montant HT (TTC ramené au taux normal).
 */
export function creditFromInvoice(
  doc: SalesDocument<CreditConditions>,
  invoice: Invoice,
  customer: Customer | null,
  fallbackLabel: string,
  newId: () => string,
): SalesDocument<CreditConditions> {
  const conditions = { ...doc.conditions, originInvoiceId: invoice.id, originNumber: invoice.number };
  if (invoice.content) {
    // Conditions de la facture reprises (moyen de paiement, livraison, pénalités), sans son acompte ni son échéancier.
    const c = invoice.content.conditions;
    conditions.paymentMethod = c.paymentMethod;
    conditions.deliveryDate = c.deliveryDate;
    conditions.otherDeliveryAddress = c.otherDeliveryAddress;
    conditions.deliveryAddress = c.deliveryAddress;
    conditions.latePenalty = c.latePenalty || conditions.latePenalty;
    return {
      ...doc,
      customer: invoice.content.customer,
      lines: invoice.content.lines.map((l) => ({ ...l, id: newId() })),
      globalDiscount: invoice.content.globalDiscount,
      conditions,
    };
  }
  const line = newLine(newId());
  return {
    ...doc,
    customer,
    lines: [
      {
        ...line,
        label: fallbackLabel,
        unit: "forfait",
        unitPrice: centsToAmountInput(Math.round(invoice.grossCents / (1 + vatPercent("normal") / 100))),
      },
    ],
    conditions,
  };
}
