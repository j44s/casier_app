import type { Tier } from "@casier/tiers/domain/tier";
import { amountInputToCents } from "@casier/core/amount";
import { addDays } from "@casier/core/dates";
import {
  bankDetailsMissing,
  type DeliveryAddress,
  deliveryAddressFrom,
  deliveryAddressIssues,
  EMPTY_DELIVERY_ADDRESS,
  type Emitter,
  type PaymentMethod,
  paymentMethodFrom,
  type SalesDocument,
} from "@casier/facturier/domain/sales-document";

/**
 * Conditions d'une facture (facturier, ADR 0014) : échéance, moyen de paiement, acompte, échéancier, livraison,
 * pénalités de retard, mention. Propres à la facture : l'avoir a les siennes (`credit-conditions.ts`). La catégorie
 * de l'opération n'en fait pas partie : elle se déduit des lignes (`operationCategory`). Pur.
 */

/** Date limite de paiement : comptant (jour de la facture), à réception (J+7), sous X jours, date choisie. */
export const DUE_MODES = ["comptant", "reception", "jours", "date"] as const;
type DueMode = (typeof DUE_MODES)[number];
/** Raccourcis de « sous X jours ». */
export const DUE_DAYS_PRESETS = [10, 15, 30, 45, 60] as const;
/** « À réception » : échéance fixée à sept jours après la facture. */
const RECEPTION_DAYS = 7;

export const SCHEDULE_MAX = 250;
export const PENALTY_MAX = 250;
export const MENTION_MAX = 500;

export type InvoiceConditions = {
  dueMode: DueMode;
  /** Nombre de jours (« sous X jours »), texte saisi. */
  dueDays: string;
  /** Date choisie (AAAA-MM-JJ). */
  dueDate: string;
  paymentMethod: PaymentMethod | null;
  /** Acompte ou règlement déjà reçu, écriture canonique (« » : rien). */
  deposit: string;
  /** Paiement en plusieurs fois, avec l'échéancier en texte. */
  installments: boolean;
  schedule: string;
  /** Date de livraison ou d'exécution (AAAA-MM-JJ, « » : non précisée). */
  deliveryDate: string;
  otherDeliveryAddress: boolean;
  deliveryAddress: DeliveryAddress;
  /** Pénalités de retard (prérempli par le texte légal, traduit par l'interface). */
  latePenalty: string;
  /** Rémunération pour copie privée (support d'enregistrement). */
  rcp: boolean;
  mention: string;
};

export const defaultInvoiceConditions = (latePenalty: string): InvoiceConditions => ({
  dueMode: "reception",
  dueDays: "30",
  dueDate: "",
  paymentMethod: "virement",
  deposit: "",
  installments: false,
  schedule: "",
  deliveryDate: "",
  otherDeliveryAddress: false,
  deliveryAddress: EMPTY_DELIVERY_ADDRESS,
  latePenalty,
  rcp: false,
  mention: "",
});

const days = (text: string) => (/^\d{1,3}$/.test(text.trim()) ? Number(text) : null);

/** Date d'échéance (AAAA-MM-JJ) ; « » si elle n'est pas encore définie. */
export function invoiceDueOn(issuedOn: string, c: InvoiceConditions): string {
  if (c.dueMode === "comptant") return issuedOn;
  if (c.dueMode === "reception") return addDays(issuedOn, RECEPTION_DAYS);
  if (c.dueMode === "jours") {
    const n = days(c.dueDays);
    return n === null ? "" : addDays(issuedOn, n);
  }
  return c.dueDate;
}

/** Acompte en centimes (0 si vide ou invalide). */
export const depositCents = (c: InvoiceConditions) => amountInputToCents(c.deposit) ?? 0;

export type InvoiceConditionIssue =
  | "paymentMethod"
  | "bankDetails"
  | "dueDays"
  | "dueDate"
  | "deposit"
  | "schedule"
  | "deliveryAddress";

/** Ce qui manque ou ne va pas (vide : conditions complètes). `grossCents` : TTC du document (acompte au plus). */
export function invoiceConditionIssues(
  c: InvoiceConditions,
  emitter: Emitter,
  issuedOn: string,
  grossCents: number,
): InvoiceConditionIssue[] {
  const issues: InvoiceConditionIssue[] = [];
  if (!c.paymentMethod) issues.push("paymentMethod");
  if (bankDetailsMissing(c.paymentMethod, emitter)) issues.push("bankDetails");
  if (c.dueMode === "jours" && days(c.dueDays) === null) issues.push("dueDays");
  if (c.dueMode === "date" && (!c.dueDate || c.dueDate < issuedOn)) issues.push("dueDate");
  if (c.deposit && (amountInputToCents(c.deposit) === null || depositCents(c) > grossCents)) issues.push("deposit");
  if (c.installments && !c.schedule.trim()) issues.push("schedule");
  if (c.otherDeliveryAddress && deliveryAddressIssues(c.deliveryAddress).length > 0) issues.push("deliveryAddress");
  return issues;
}

/** Correspondance des moyens de la fiche client vers ceux du document. */
const MEANS_FROM_CLIENT: Record<Exclude<Tier["paymentMeans"], "">, PaymentMethod> = {
  virement: "virement",
  prelevement: "prelevement",
  cheque: "cheque",
  carte: "carte",
  especes: "especes",
};

/**
 * Conditions préremplies pour un client : d'abord sa fiche (moyen et condition de règlement), puis, prioritaires,
 * les conditions de sa dernière facture (`last`). Le reste (livraison, acompte, mention) ne change pas.
 */
export function conditionsForCustomer(
  current: InvoiceConditions,
  client: Tier,
  last: InvoiceConditions | undefined,
): InvoiceConditions {
  if (last) {
    return {
      ...current,
      dueMode: last.dueMode === "date" ? "jours" : last.dueMode,
      dueDays: last.dueDays,
      paymentMethod: last.paymentMethod,
      latePenalty: last.latePenalty || current.latePenalty,
    };
  }
  const next = { ...current };
  if (client.paymentMeans) next.paymentMethod = MEANS_FROM_CLIENT[client.paymentMeans];
  if (client.paymentTerms === "reception") next.dueMode = "reception";
  else if (client.paymentTerms) {
    next.dueMode = "jours";
    next.dueDays = { "30-jours": "30", "45-jours-fin-de-mois": "45", "60-jours": "60" }[client.paymentTerms];
  }
  return next;
}

/**
 * Point de départ d'une facture venue d'un autre document (devis accepté) : client, lignes, remise, et les
 * conditions communes. Fourni par l'écran, qui connaît le devis ; le module factures ne dépend pas des devis.
 */
export type InvoiceSeed = {
  /** Numéro du document d'origine (« D-2026-004 »), affiché en rappel. */
  sourceNumber: string;
  customer: Tier | null;
  lines: SalesDocument<unknown>["lines"];
  globalDiscount: string;
  paymentMethod?: PaymentMethod | null;
  /** Adresse de livraison différente reprise du devis. */
  deliveryAddress?: DeliveryAddress;
};

/** Conditions enregistrées, remises à la forme actuelle (moyen de paiement unique, adresse détaillée). */
export function invoiceConditionsFrom(raw: unknown): InvoiceConditions {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<InvoiceConditions> & { paymentMethods?: unknown };
  const { paymentMethods: _old, ...rest } = r;
  return {
    ...defaultInvoiceConditions(""),
    ...rest,
    deliveryAddress: deliveryAddressFrom(r.deliveryAddress),
    paymentMethod: paymentMethodFrom(r),
  };
}
