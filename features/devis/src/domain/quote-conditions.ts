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
} from "@casier/facturier/domain/sales-document";

/**
 * Conditions d'un devis (section « Conditions » du facturier) : validité, livraison, moyen de paiement, mention
 * particulière. Propres au devis : la facture et l'avoir ont les leurs (`@casier/factures`). La catégorie de
 * l'opération n'en fait pas partie : elle se déduit des lignes (`operationCategory`). Pur.
 */

/** Durées de validité proposées, en jours. */
export const VALIDITY_DAYS = [15, 30, 45, 60, 90] as const;
type ValidityDays = (typeof VALIDITY_DAYS)[number];

/** Longueurs maximales des textes libres. */
export const MENTION_MAX = 500;

export type QuoteConditions = {
  validityDays: ValidityDays;
  /** Délai de livraison ou d'exécution (texte libre). */
  deliveryDelay: string;
  /** Adresse de livraison différente de celle du client. */
  otherDeliveryAddress: boolean;
  deliveryAddress: DeliveryAddress;
  paymentMethod: PaymentMethod | null;
  mention: string;
};

export const DEFAULT_QUOTE_CONDITIONS: QuoteConditions = {
  validityDays: 30,
  deliveryDelay: "",
  otherDeliveryAddress: false,
  deliveryAddress: EMPTY_DELIVERY_ADDRESS,
  paymentMethod: "virement",
  mention: "",
};

/** Fin de validité (AAAA-MM-JJ). */
export const quoteValidUntil = (issuedOn: string, c: QuoteConditions) => addDays(issuedOn, c.validityDays);

type ConditionIssue = "paymentMethod" | "bankDetails" | "deliveryAddress";

/** Ce qui manque aux conditions (vide : complètes). */
export function quoteConditionIssues(c: QuoteConditions, emitter: Emitter): ConditionIssue[] {
  const issues: ConditionIssue[] = [];
  if (!c.paymentMethod) issues.push("paymentMethod");
  if (bankDetailsMissing(c.paymentMethod, emitter)) issues.push("bankDetails");
  if (c.otherDeliveryAddress && deliveryAddressIssues(c.deliveryAddress).length > 0) issues.push("deliveryAddress");
  return issues;
}

/** Conditions enregistrées, remises à la forme actuelle (moyen de paiement unique, adresse détaillée). */
export function quoteConditionsFrom(raw: unknown): QuoteConditions {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<QuoteConditions> & { paymentMethods?: unknown };
  const { paymentMethods: _old, ...rest } = r;
  return {
    ...DEFAULT_QUOTE_CONDITIONS,
    ...rest,
    deliveryAddress: deliveryAddressFrom(r.deliveryAddress),
    paymentMethod: paymentMethodFrom(r),
  };
}
