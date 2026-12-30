/*
 * Montants en euros : lecture, écriture et contrôle, communs à tous les écrans (et au serveur). Pur : pas de React.
 *
 * Un montant saisi circule en texte, dans l'écriture « canonique » d'un champ : « 1234,50 » (virgule, deux décimales,
 * sans espace), ou « » pour un champ vide. Les calculs se font en centimes entiers (pas d'erreur d'arrondi).
 */
import { DEFAULT_LOCALE, intlLocale, type Locale } from "./i18n";
import { digitsOnly } from "./validation";

/** Plus grand montant saisissable, en centimes (999 999 999,99 €). */
export const MAX_AMOUNT_CENTS = 99_999_999_999;

/** « 1 234,5 », « 1234.50 », « 12 € » → 1234.5 ; texte vide → undefined ; saisie invalide → NaN. */
export function parseAmount(text: string): number | undefined {
  const clean = text.replace(/[\s  €]/g, "").replace(",", ".");
  if (!clean) return undefined;
  if (!/^-?\d+(\.\d{1,2})?$/.test(clean)) return Number.NaN;
  return Number(clean);
}

/** 1234.5 → « 1234,50 » (écriture canonique d'un champ). */
export const formatAmountInput = (n: number) => n.toFixed(2).replace(".", ",");

type MoneyOptions = {
  /** Devise ISO 4217 (euro par défaut). */
  currency?: string;
  /** Signe toujours affiché, sauf pour zéro (« +12,00 € », « −3,50 € »). */
  signed?: boolean;
  /** Nombre fixe de décimales (sinon celui de la devise : 2 pour l'euro). */
  fractionDigits?: number;
};

/** Formats déjà construits (un `Intl.NumberFormat` coûte cher à créer ; les listes en affichent des centaines). */
const moneyFormats = new Map<string, Intl.NumberFormat>();
const compactMoneyFormats = new Map<string, Intl.NumberFormat>();

/** Euros → montant abrégé selon la langue (12450 → « 12,5 k € », 1200000 → « 1,2 M € »). */
export function formatEurosCompact(n: number, locale: Locale = DEFAULT_LOCALE, currency = "EUR"): string {
  const key = `${locale}|${currency}`;
  let format = compactMoneyFormats.get(key);
  if (!format) {
    format = new Intl.NumberFormat(intlLocale(locale), {
      style: "currency",
      currency,
      notation: "compact",
      maximumFractionDigits: 1,
    });
    compactMoneyFormats.set(key, format);
  }
  return format.format(n);
}

/** Euros (ou autre devise) → montant affiché selon la langue (1234.5 → « 1 234,50 € » ; `fractionDigits: 0` → « 1 235 € »). */
export function formatEuros(
  n: number,
  locale: Locale = DEFAULT_LOCALE,
  { currency = "EUR", signed = false, fractionDigits }: MoneyOptions = {},
): string {
  const key = `${locale}|${currency}|${signed}|${fractionDigits ?? ""}`;
  let format = moneyFormats.get(key);
  if (!format) {
    format = new Intl.NumberFormat(intlLocale(locale), {
      style: "currency",
      currency,
      signDisplay: signed ? "exceptZero" : "auto",
      ...(fractionDigits === undefined
        ? {}
        : { minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits }),
    });
    moneyFormats.set(key, format);
  }
  return format.format(n);
}

/** Centimes → montant affiché selon la langue (123450 → « 1 234,50 € »). */
export const formatCents = (cents: number, locale: Locale = DEFAULT_LOCALE, currency = "EUR") =>
  formatEuros(cents / 100, locale, { currency });

/** Euros → centimes entiers (1234.5 → 123450). */
export const toCents = (euros: number) => Math.round(euros * 100);

/** Centimes → écriture canonique (123450 → « 1234,50 » ; `null` → « »). */
export const centsToAmountInput = (cents: number | null) => (cents === null ? "" : formatAmountInput(cents / 100));

/** Écriture d'un champ → centimes, ou `null` (vide, invalide ou négatif). */
export function amountInputToCents(text: string): number | null {
  const n = parseAmount(text);
  return n === undefined || Number.isNaN(n) || n < 0 ? null : toCents(n);
}

/**
 * Saisie « terminal de paiement » : les chiffres tapés remplissent le montant par la droite (1 → 0,01 ; 12 → 0,12 ;
 * 123 → 1,23). Tous les chiffres du texte comptent, le reste est ignoré. Aucun chiffre → `null`.
 */
export function centsFromTypedDigits(text: string): number | null {
  const digits = digitsOnly(text).replace(/^0+(?=\d)/, "");
  return digits ? Number(digits) : null;
}

/** Contrôle d'un montant saisi (identifiant ; chaque écran choisit son message). */
type AmountError = "required" | "invalid" | "zero" | "tooLow" | "tooHigh";

type AmountRules = {
  /** Champ obligatoire (vide → `required`). */
  required?: boolean;
  /** Strictement positif (0 → `zero`). */
  positive?: boolean;
  /** Minimum, en euros (inclus). */
  min?: number;
  /** Maximum, en euros (inclus). */
  max?: number;
};

/** Première règle non respectée par la saisie, ou `null`. Un champ facultatif vide est toujours valide. */
export function amountError(text: string, rules: AmountRules = {}): AmountError | null {
  const n = parseAmount(text);
  if (n === undefined) return rules.required ? "required" : null;
  if (Number.isNaN(n) || n < 0 || toCents(n) > MAX_AMOUNT_CENTS) return "invalid";
  const cents = toCents(n);
  if (rules.positive && cents === 0) return "zero";
  if (rules.min !== undefined && cents < toCents(rules.min)) return "tooLow";
  if (rules.max !== undefined && cents > toCents(rules.max)) return "tooHigh";
  return null;
}

/* ---------- TTC, TVA et HT ---------- */

/** Les trois montants d'une facture : TTC (`gross`), TVA (`vat`), HT (`net`). */
export type AmountBreakdown<T> = { gross: T; vat: T; net: T };

/** Montant déduit des deux autres, ou `null` (rien à déduire : moins de deux montants, ou les trois déjà là). */
type ComputedAmount = keyof AmountBreakdown<unknown> | null;

/**
 * Complète les montants d'une facture à partir de deux d'entre eux (TTC = HT + TVA) :
 * - TTC et HT → TVA ; TTC et TVA → HT ; HT et TVA → TTC ;
 * - les trois saisis : rien n'est recalculé, `mismatch` signale si HT + TVA ≠ TTC ;
 * - un seul (ou aucun) : rien n'est déduit.
 * Entrées en écriture de champ (« 1234,50 », « » ; `null` ou `undefined` = vide) ; un montant illisible compte comme
 * vide. Sorties en écriture canonique. `negative` : la déduction donnerait un montant négatif (HT > TTC…) ; il n'est
 * alors pas déduit. Calcul en centimes : pas d'erreur d'arrondi.
 */
export function completeAmounts(input: Partial<AmountBreakdown<string | null>>): AmountBreakdown<string> & {
  computed: ComputedAmount;
  error: "mismatch" | "negative" | null;
} {
  const gross = amountInputToCents(input.gross ?? "");
  const vat = amountInputToCents(input.vat ?? "");
  const net = amountInputToCents(input.net ?? "");
  const result = {
    gross: centsToAmountInput(gross),
    vat: centsToAmountInput(vat),
    net: centsToAmountInput(net),
    computed: null as ComputedAmount,
    error: null as "mismatch" | "negative" | null,
  };
  const filled = [gross, vat, net].filter((c) => c !== null).length;
  if (filled === 3) {
    if (net! + vat! !== gross!) result.error = "mismatch";
    return result;
  }
  if (filled < 2) return result;

  // Exactement deux montants : le troisième s'en déduit.
  const [key, cents]: [Exclude<ComputedAmount, null>, number] =
    gross === null ? ["gross", net! + vat!] : vat === null ? ["vat", gross - net!] : ["net", gross - vat];
  if (cents < 0) {
    result.error = "negative";
    return result;
  }
  result[key] = centsToAmountInput(cents);
  result.computed = key;
  return result;
}
