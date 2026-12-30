import { amountError, amountInputToCents, centsToAmountInput } from "@casier/core/amount";
import { foldText } from "@casier/core/text";

/**
 * Base article des ventes : produits et prestations, avec prix unitaire HT, taux de TVA et unité. Pur.
 * Les identifiants (genre, taux, unité, erreurs) sont traduits par l'interface (`src/i18n`).
 */

export const ARTICLE_KINDS = ["bien", "service"] as const;
export type ArticleKind = (typeof ARTICLE_KINDS)[number];

/** Taux de TVA français, par nom (une clé de traduction ne peut pas contenir de point). */
export const VAT_RATES = ["normal", "intermediaire", "reduit", "particulier", "exonere"] as const;
export type VatRate = (typeof VAT_RATES)[number];
const VAT_PERCENT: Record<VatRate, number> = {
  normal: 20,
  intermediaire: 10,
  reduit: 5.5,
  particulier: 2.1,
  exonere: 0,
};

export const UNITS = ["piece", "heure", "jour", "forfait", "kg", "metre"] as const;
export type Unit = (typeof UNITS)[number];

/** Taux en pour cent (20, 10, 5.5…). */
export const vatPercent = (rate: VatRate) => VAT_PERCENT[rate];

/** Longueur maximale du détail (texte repris sur le devis ou la facture). */
export const DETAIL_MAX = 1024;

export type Article = {
  id: string;
  /** Code produit, unique dans l'entreprise. */
  code: string;
  kind: ArticleKind;
  /** Désignation. */
  label: string;
  detail: string;
  /** Prix unitaire HT en centimes ; `null` : à compléter (article importé incomplet). */
  unitPriceCents: number | null;
  vatRate: VatRate;
  unit: Unit;
  /** Inactif : n'est plus proposé sur les nouveaux devis et factures. */
  active: boolean;
};

/** Copie de travail du formulaire : le prix circule en écriture canonique (« 12,50 »). */
export type ArticleDraft = Omit<Article, "id" | "unitPriceCents"> & { unitPrice: string };
type ArticleField = keyof ArticleDraft;

export const EMPTY_ARTICLE: ArticleDraft = {
  code: "",
  kind: "bien",
  label: "",
  detail: "",
  unitPrice: "",
  vatRate: "normal",
  unit: "piece",
  active: true,
};

export const toDraft = ({ id: _id, unitPriceCents, ...rest }: Article): ArticleDraft => ({
  ...rest,
  unitPrice: centsToAmountInput(unitPriceCents),
});

export const fromDraft = ({ unitPrice, ...d }: ArticleDraft): Omit<Article, "id"> => ({
  ...d,
  code: d.code.trim().toUpperCase(),
  label: d.label.trim(),
  detail: d.detail.trim(),
  unitPriceCents: amountInputToCents(unitPrice),
});

type ArticleError = "required" | "duplicate" | "tooLong" | "invalid" | "tooHigh";

/**
 * Erreurs par champ (vide : article valide). `others` : les autres articles de l'entreprise (code unique).
 */
export function validateArticle(
  d: ArticleDraft,
  others: readonly Article[] = [],
): Partial<Record<ArticleField, ArticleError>> {
  const errors: Partial<Record<ArticleField, ArticleError>> = {};
  const code = d.code.trim().toUpperCase();
  if (!code) errors.code = "required";
  else if (others.some((a) => a.code === code)) errors.code = "duplicate";
  if (!d.label.trim()) errors.label = "required";
  if (d.detail.length > DETAIL_MAX) errors.detail = "tooLong";
  const price = amountError(d.unitPrice, { required: true });
  if (price) errors.unitPrice = price === "required" ? "required" : price === "tooHigh" ? "tooHigh" : "invalid";
  return errors;
}

/** Article enregistré mais incomplet (filtre « En erreur ») : il ne passerait pas le formulaire. */
export const hasIssues = (article: Article) => Object.keys(validateArticle(toDraft(article))).length > 0;

/** Montants d'une quantité de l'article, en centimes (TVA arrondie au centime). */
export function articleTotals(unitPriceCents: number | null, vatRate: VatRate, quantity = 1) {
  const net = (unitPriceCents ?? 0) * quantity;
  const vat = Math.round((net * VAT_PERCENT[vatRate]) / 100);
  return { net, vat, gross: net + vat };
}

export type ArticleFilters = { query: string; kind: ArticleKind | "all"; issuesOnly: boolean };

/** Recherche (code, désignation, détail), genre et « En erreur », triés par code. */
export function filterArticles(articles: readonly Article[], f: ArticleFilters): Article[] {
  const q = foldText(f.query.trim());
  return articles
    .filter(
      (a) =>
        (!q || foldText(`${a.code} ${a.label} ${a.detail}`).includes(q)) &&
        (f.kind === "all" || a.kind === f.kind) &&
        (!f.issuesOnly || hasIssues(a)),
    )
    .sort((a, b) => a.code.localeCompare(b.code, "fr", { numeric: true }));
}
