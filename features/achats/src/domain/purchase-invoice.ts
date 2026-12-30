/*
 * Factures fournisseurs (achats) : état, filtres. Pur : la date du jour est passée en paramètre.
 * Contrairement aux factures de vente, pas de rédaction ici (une facture d'achat vient d'un dépôt de fichier) :
 * lecture, recherche et filtres seulement.
 */
import { foldText } from "@casier/core/text";

const PURCHASE_INVOICE_STATUSES = ["a-approuver", "a-payer", "payee", "refusee"] as const;
export type PurchaseInvoiceStatus = (typeof PURCHASE_INVOICE_STATUSES)[number];

/** Filtres par état, dans l'ordre de la barre (« Tous » en tête). */
export const STATE_FILTERS = ["all", ...PURCHASE_INVOICE_STATUSES] as const;
type StateFilter = (typeof STATE_FILTERS)[number];

export type PurchaseInvoice = {
  id: string;
  /** Fournisseur connu (`Supplier.id`), ou vide si la facture est arrivée avant la création de sa fiche. */
  supplierId: string;
  /** Nom affiché (celui du fournisseur s'il est connu, sinon celui lu sur le document). */
  supplierName: string;
  /** Nom du fichier déposé. */
  fileName: string;
  /** Date de la facture, AAAA-MM-JJ. */
  invoiceDate: string;
  /** Montant TTC en centimes, toujours positif (un avoir s'affiche à part). */
  amountCents: number;
  /** Avoir fournisseur plutôt que facture. */
  isCredit: boolean;
  status: PurchaseInvoiceStatus;
};

export type PurchaseInvoiceFilters = {
  state: StateFilter;
  query: string;
  /** Période de la date de facture (AAAA-MM-JJ, bornes incluses ; « » : ouverte). */
  from: string;
  to: string;
  /** Montant TTC minimal et maximal, en écriture canonique (« 100,00 » ; « » : sans borne). */
  min: string;
  max: string;
};

export const NO_FILTERS: PurchaseInvoiceFilters = { state: "all", query: "", from: "", to: "", min: "", max: "" };

/** Factures visibles (sans tri : la liste trie par colonne). `toCents` : lecture d'un montant saisi. */
export function filterPurchaseInvoices(
  invoices: readonly PurchaseInvoice[],
  f: PurchaseInvoiceFilters,
  toCents: (text: string) => number | null,
): PurchaseInvoice[] {
  const q = foldText(f.query.trim());
  const min = toCents(f.min);
  const max = toCents(f.max);
  return invoices.filter((i) => {
    if (f.state !== "all" && i.status !== f.state) return false;
    if ((f.from && i.invoiceDate < f.from) || (f.to && i.invoiceDate > f.to)) return false;
    if ((min !== null && i.amountCents < min) || (max !== null && i.amountCents > max)) return false;
    return !q || foldText(`${i.supplierName} ${i.fileName}`).includes(q);
  });
}

/** Nombre de factures par état (compteurs de la barre). */
export function countByStatus(invoices: readonly PurchaseInvoice[]): Record<PurchaseInvoiceStatus, number> {
  const counts: Record<PurchaseInvoiceStatus, number> = { "a-approuver": 0, "a-payer": 0, payee: 0, refusee: 0 };
  for (const i of invoices) counts[i.status]++;
  return counts;
}

/** Total TTC des factures visibles (les avoirs comptent en négatif). */
export const totalCents = (invoices: readonly PurchaseInvoice[]) =>
  invoices.reduce((sum, i) => sum + (i.isCredit ? -i.amountCents : i.amountCents), 0);
