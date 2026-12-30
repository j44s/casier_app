import { type ArticleKind, type Unit, type VatRate, vatPercent } from "@casier/articles/domain/article";
import type { Tier } from "@casier/tiers/domain/tier";
import { amountInputToCents } from "@casier/core/amount";
import { isFrenchPostalCode } from "@casier/core/validation";
import type { CompanyInfo } from "@casier/parametres-entreprise/domain/company";

/**
 * Document de vente en cours de rédaction (devis, facture, avoir) : émetteur, client, lignes, remise globale, et des
 * conditions propres au type (`C`, définies par le module du document : `@casier/devis`, `@casier/factures`).
 * Pur : ni React, ni navigateur ; les identifiants (`id`) et la date du jour arrivent en paramètre.
 */

export type SalesKind = "quote" | "invoice" | "credit";

/** Préfixe des numéros : D-2026-001, F-2026-001, AV-2026-001. */
const NUMBER_PREFIX: Record<SalesKind, string> = { quote: "D", invoice: "F", credit: "AV" };

/** Émetteur : copie de la fiche de l'entreprise, modifiable pour ce document seulement. `logo` : image en data URL
 * (« » : aucun). */
export type Emitter = { logo: string } & Pick<
  CompanyInfo,
  | "legalName"
  | "tradeName"
  | "legalForm"
  | "siret"
  | "address"
  | "address2"
  | "postalCode"
  | "city"
  | "country"
  | "email"
  | "phone"
  | "vatNumber"
  | "vatFranchise"
  | "naf"
  | "deee"
  | "approvedAssociation"
  | "vatOnDebits"
  | "iban"
  | "bic"
>;

const EMITTER_TEXT_FIELDS = [
  "siret",
  "legalForm",
  "legalName",
  "tradeName",
  "address",
  "address2",
  "postalCode",
  "city",
  "country",
  "email",
  "phone",
  "vatNumber",
  "naf",
  "iban",
  "bic",
] as const satisfies readonly (keyof Emitter)[];
export type EmitterTextField = (typeof EMITTER_TEXT_FIELDS)[number];

export const EMITTER_SWITCHES = [
  "vatFranchise",
  "deee",
  "approvedAssociation",
  "vatOnDebits",
] as const satisfies readonly (keyof Emitter)[];

export const emitterFrom = (info: CompanyInfo): Emitter => ({
  logo: info.logo ?? "",
  legalName: info.legalName,
  tradeName: info.tradeName,
  legalForm: info.legalForm,
  siret: info.siret,
  address: info.address,
  address2: info.address2,
  postalCode: info.postalCode,
  city: info.city,
  country: info.country,
  email: info.email,
  phone: info.phone,
  vatNumber: info.vatNumber,
  vatFranchise: info.vatFranchise,
  naf: info.naf,
  deee: info.deee,
  approvedAssociation: info.approvedAssociation,
  vatOnDebits: info.vatOnDebits,
  iban: info.iban,
  bic: info.bic,
});

/** Champs de l'émetteur obligatoires sur un document de vente. */
export const EMITTER_REQUIRED: readonly EmitterTextField[] = ["legalName", "siret", "address", "postalCode", "city"];
export const emitterMissing = (e: Emitter): EmitterTextField[] => EMITTER_REQUIRED.filter((k) => !e[k].trim());

/** Client : copie de la fiche au moment du choix (le document garde ce qui a été facturé). */
export type Customer = Tier;

/**
 * Ligne de produit ou de service. Quantité, prix et remise circulent en écriture canonique (« 1,5 », « 12,50 »,
 * « 10 ») : le tableau les édite tels quels, les totaux les lisent avec `lineNumbers`.
 */
export type Line = {
  id: string;
  /** Article de la base d'origine ; `null` : ligne libre. */
  articleId: string | null;
  /** Bien ou service : donne la catégorie de l'opération (`operationCategory`). Celle de l'article, sinon choisie. */
  kind: ArticleKind;
  code: string;
  label: string;
  detail: string;
  quantity: string;
  unit: Unit;
  unitPrice: string;
  /** Remise de la ligne, en pour cent (« » : aucune). */
  discount: string;
  vatRate: VatRate;
};

export type SalesDocument<C> = {
  kind: SalesKind;
  /** Date d'émission, AAAA-MM-JJ. */
  issuedOn: string;
  emitter: Emitter;
  customer: Customer | null;
  lines: Line[];
  /** Remise globale en pour cent (« » : aucune). */
  globalDiscount: string;
  conditions: C;
  /** Début de la rédaction (ISO) : sert de numéro provisoire (« Brouillon du … »). */
  startedAt: string;
};

export function newDocument<C>(kind: SalesKind, now: Date, today: string, emitter: Emitter, conditions: C) {
  return {
    kind,
    issuedOn: today,
    emitter,
    customer: null,
    lines: [],
    globalDiscount: "",
    conditions,
    startedAt: now.toISOString(),
  } satisfies SalesDocument<C>;
}

export function newLine(
  id: string,
  article?: {
    id: string;
    kind: ArticleKind;
    code: string;
    label: string;
    detail: string;
    unit: Unit;
    unitPriceCents: number | null;
    vatRate: VatRate;
  },
): Line {
  return {
    id,
    articleId: article?.id ?? null,
    kind: article?.kind ?? "bien",
    code: article?.code ?? "",
    label: article?.label ?? "",
    detail: article?.detail ?? "",
    quantity: "1",
    unit: article?.unit ?? "piece",
    unitPrice: article?.unitPriceCents == null ? "" : (article.unitPriceCents / 100).toFixed(2).replace(".", ","),
    discount: "",
    vatRate: article?.vatRate ?? "normal",
  };
}

/** « 1,5 » → 1.5 ; vide → `null` ; invalide → `NaN`. Jusqu'à trois décimales. */
export function parseDecimal(text: string): number | null {
  const clean = text.replace(/\s/g, "").replace(",", ".");
  if (!clean) return null;
  return /^\d+(\.\d{1,3})?$/.test(clean) ? Number(clean) : Number.NaN;
}

/** Pourcentage de remise : vide → 0 ; hors de 0..100 → `NaN`. */
const percent = (text: string) => {
  const n = parseDecimal(text);
  return n === null ? 0 : n > 100 ? Number.NaN : n;
};

type LineIssue = "label" | "quantity" | "unitPrice" | "discount";

/** Erreurs d'une ligne (identifiants de champs ; vide : ligne complète). */
export function lineIssues(line: Line): LineIssue[] {
  const issues: LineIssue[] = [];
  if (!line.label.trim()) issues.push("label");
  const qty = parseDecimal(line.quantity);
  if (qty === null || !(qty > 0)) issues.push("quantity");
  if (amountInputToCents(line.unitPrice) === null) issues.push("unitPrice");
  if (Number.isNaN(percent(line.discount))) issues.push("discount");
  return issues;
}

/** Montant HT d'une ligne après sa remise, en centimes (0 tant que la ligne est incomplète). */
export function lineNet(line: Line): number {
  const qty = parseDecimal(line.quantity);
  const price = amountInputToCents(line.unitPrice);
  const discount = percent(line.discount);
  if (qty === null || Number.isNaN(qty) || price === null || Number.isNaN(discount)) return 0;
  return Math.round(price * qty * (1 - discount / 100));
}

type VatBase = { rate: VatRate; percent: number; base: number; vat: number };

export type Totals = {
  /** Somme des lignes (après leurs remises), avant la remise globale. */
  lines: number;
  globalDiscount: number;
  net: number;
  bases: VatBase[];
  vat: number;
  gross: number;
};

/**
 * Totaux en centimes. La remise globale s'applique à chaque taux de TVA (base remisée arrondie au centime), puis la
 * TVA se calcule par taux. En franchise en base de TVA, aucune TVA.
 */
export function documentTotals(doc: Pick<SalesDocument<unknown>, "lines" | "globalDiscount" | "emitter">): Totals {
  const global = percent(doc.globalDiscount);
  const factor = Number.isNaN(global) ? 1 : 1 - global / 100;
  const byRate = new Map<VatRate, number>();
  for (const line of doc.lines) byRate.set(line.vatRate, (byRate.get(line.vatRate) ?? 0) + lineNet(line));
  const lines = [...byRate.values()].reduce((a, b) => a + b, 0);
  const bases = [...byRate]
    .map(([rate, sum]) => {
      const pct = doc.emitter.vatFranchise ? 0 : vatPercent(rate);
      const base = Math.round(sum * factor);
      return { rate, percent: pct, base, vat: Math.round((base * pct) / 100) };
    })
    .sort((a, b) => b.percent - a.percent);
  const net = bases.reduce((a, b) => a + b.base, 0);
  const vat = bases.reduce((a, b) => a + b.vat, 0);
  return { lines, globalDiscount: lines - net, net, bases, vat, gross: net + vat };
}

export const globalDiscountError = (text: string) => Number.isNaN(percent(text));

/** Sections du document, dans l'ordre du sommaire. */
export const SECTIONS = ["emitter", "customer", "lines", "conditions"] as const;
export type SectionId = (typeof SECTIONS)[number];

/** Sections communes complètes (les conditions sont jugées par le module du document). */
export function commonSections(doc: SalesDocument<unknown>): Record<Exclude<SectionId, "conditions">, boolean> {
  return {
    emitter: emitterMissing(doc.emitter).length === 0,
    customer: doc.customer !== null,
    lines: doc.lines.length > 0 && doc.lines.every((l) => lineIssues(l).length === 0),
  };
}

/** Numéro suivant pour l'année : D-2026-007 après D-2026-006 (les autres années et types sont ignorés). */
export function nextNumber(kind: SalesKind, year: number, existing: readonly string[]): string {
  const prefix = `${NUMBER_PREFIX[kind]}-${year}-`;
  const last = existing
    .filter((n) => n.startsWith(prefix))
    .map((n) => Number(n.slice(prefix.length)))
    .filter(Number.isFinite)
    .reduce((a, b) => Math.max(a, b), 0);
  return `${prefix}${String(last + 1).padStart(3, "0")}`;
}

/** Moyens de paiement proposés dans les conditions (identifiants, traduits par `paymentMethods.<id>`). */
export const PAYMENT_METHODS = [
  "virement",
  "prelevement",
  "cheque",
  "especes",
  "titre-interbancaire",
  "carte",
  "lettre-de-change",
] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

const isPaymentMethod = (v: unknown): v is PaymentMethod => PAYMENT_METHODS.includes(v as PaymentMethod);

/** L'émetteur a-t-il un IBAN et un BIC ? Sans eux, le virement n'est pas proposé (norme EN 16931). */
export const hasBankDetails = (emitter: Emitter) => Boolean(emitter.iban.trim() && emitter.bic.trim());

/** Virement choisi sans IBAN ni BIC de l'émetteur (copie ancienne, ou émetteur modifié après coup). */
export const bankDetailsMissing = (method: PaymentMethod | null, emitter: Emitter) =>
  method === "virement" && !hasBankDetails(emitter);

/**
 * Document de départ (ou client choisi) : pas de virement préchoisi si l'émetteur n'a ni IBAN ni BIC, le moyen reste
 * à choisir. Pour les conditions qui ont un `paymentMethod` (devis, facture, avoir).
 */
export const withAvailablePayment = <C extends { paymentMethod: PaymentMethod | null }>(
  doc: SalesDocument<C>,
): SalesDocument<C> =>
  bankDetailsMissing(doc.conditions.paymentMethod, doc.emitter)
    ? { ...doc, conditions: { ...doc.conditions, paymentMethod: null } }
    : doc;

/**
 * Catégorie de l'opération (mention obligatoire de la facturation électronique), déduite des lignes : que des biens
 * → livraison de biens ; que des services → prestation de services ; les deux → mixte. `null` sans ligne.
 */
type OperationCategory = "biens" | "services" | "mixte";
export function operationCategory(lines: readonly Pick<Line, "kind">[]): OperationCategory | null {
  if (lines.length === 0) return null;
  const goods = lines.some((l) => l.kind === "bien");
  const services = lines.some((l) => l.kind === "service");
  return goods && services ? "mixte" : goods ? "biens" : "services";
}

/** Déplace la ligne `from` à la position `to` (glisser-déposer, « Monter », « Descendre »). */
export function moveLine<T>(lines: readonly T[], from: number, to: number): T[] {
  const next = [...lines];
  const [moved] = next.splice(from, 1);
  if (moved === undefined) return [...lines];
  next.splice(Math.max(0, Math.min(to, next.length)), 0, moved);
  return next;
}

/** Pays proposés pour une adresse de livraison (codes ISO 3166 ; nom affiché par `Intl.DisplayNames`). */
export const COUNTRIES = ["FR", "BE", "LU", "CH", "MC", "DE", "ES", "IT", "NL", "PT", "GB"] as const;
type Country = (typeof COUNTRIES)[number];

/** Adresse de livraison différente de celle du client. */
export type DeliveryAddress = { name: string; address: string; postalCode: string; city: string; country: Country };
export const EMPTY_DELIVERY_ADDRESS: DeliveryAddress = {
  name: "",
  address: "",
  postalCode: "",
  city: "",
  country: "FR",
};
type DeliveryAddressField = Exclude<keyof DeliveryAddress, "country">;

/** Champs manquants ou invalides de l'adresse (code postal français à cinq chiffres). */
export function deliveryAddressIssues(a: DeliveryAddress): DeliveryAddressField[] {
  const issues = (["name", "address", "postalCode", "city"] as const).filter((k) => !a[k].trim());
  if (a.country === "FR" && a.postalCode.trim() && !isFrenchPostalCode(a.postalCode)) issues.push("postalCode");
  return issues;
}

/** Adresse du client, pour « Reprendre l'adresse du client ». */
export const deliveryAddressOf = (c: Customer): DeliveryAddress => ({
  name: c.name,
  address: c.address,
  postalCode: c.postalCode,
  city: c.city,
  country: "FR",
});

/*
 * Reprise des données enregistrées avant un changement de forme (maquette : documents et copies de travail du
 * navigateur). Les conditions sont reprises par le module du document.
 */

/** Ligne enregistrée sans nature : service si l'unité est une durée ou un forfait. */
const lineFrom = (l: Line): Line =>
  l.kind ? l : { ...l, kind: ["heure", "jour", "forfait"].includes(l.unit) ? "service" : "bien" };

/** Moyen de paiement enregistré : un seul ; l'ancienne liste (`paymentMethods`) donne son premier. */
export function paymentMethodFrom(raw: { paymentMethod?: unknown; paymentMethods?: unknown }): PaymentMethod | null {
  if (raw.paymentMethod === null || isPaymentMethod(raw.paymentMethod)) return raw.paymentMethod;
  return Array.isArray(raw.paymentMethods) ? (raw.paymentMethods.find(isPaymentMethod) ?? null) : null;
}

/** Adresse de livraison enregistrée ; l'ancien texte libre va dans « Adresse ». */
export function deliveryAddressFrom(raw: unknown): DeliveryAddress {
  if (typeof raw === "string") return { ...EMPTY_DELIVERY_ADDRESS, address: raw };
  return { ...EMPTY_DELIVERY_ADDRESS, ...(raw && typeof raw === "object" ? raw : {}) };
}

/** Document enregistré, remis à la forme actuelle ; `conditions` reprend celles du module. */
export function documentFrom<C>(raw: SalesDocument<unknown>, conditions: (raw: unknown) => C): SalesDocument<C> {
  return {
    ...raw,
    emitter: { ...raw.emitter, logo: raw.emitter.logo ?? "" },
    lines: raw.lines.map(lineFrom),
    conditions: conditions(raw.conditions),
  };
}
