import { amountError, completeAmounts, formatAmountInput, parseAmount } from "@casier/core/amount";

import type { FolderBase } from "./folder-types";
import type { Item } from "./item";
import { spaceOf } from "./private-folder";

/*
 * Qualification d'un document dans le viewer : son type, puis les champs propres à la famille de ce type.
 * Trois formulaires : facture (client ou fournisseur), ticket de caisse, et un formulaire générique pour les autres.
 * Module pur : partagé par l'interface (brouillon, validation) et par le serveur (nettoyage avant enregistrement).
 */

/* ---------- types de documents ---------- */

export const DOCUMENT_TYPES = [
  "facture-client",
  "facture-fournisseur",
  "ticket-caisse",
  "releve-bancaire",
  "devis",
  "contrat",
  "bulletin-paie",
  "document-fiscal",
  "document-social",
  "acte-juridique",
  "courrier",
  "autre",
] as const;
export type DocumentType = (typeof DOCUMENT_TYPES)[number];

/** Famille de formulaire affichée pour un type. */
type QualificationForm = "facture" | "ticket" | "generique";

/* Libellés : `qualification.types.<type>`, `.groups.<groupe>`, `.categories.<catégorie>`, `.payments.<règlement>`,
   `.invoiceKinds.<type de facture>` de l'espace de noms « documents » (ADR 0009). */

const DOCUMENT_TYPE_FORM: Record<DocumentType, QualificationForm> = {
  "facture-client": "facture",
  "facture-fournisseur": "facture",
  "ticket-caisse": "ticket",
  "releve-bancaire": "generique",
  devis: "generique",
  contrat: "generique",
  "bulletin-paie": "generique",
  "document-fiscal": "generique",
  "document-social": "generique",
  "acte-juridique": "generique",
  courrier: "generique",
  autre: "generique",
};

/** Groupes de la liste « Type de document ». */
export const DOCUMENT_TYPE_GROUPS: { id: "invoices" | "expenses" | "others"; types: DocumentType[] }[] = [
  { id: "invoices", types: ["facture-client", "facture-fournisseur"] },
  { id: "expenses", types: ["ticket-caisse"] },
  {
    id: "others",
    types: [
      "releve-bancaire",
      "devis",
      "contrat",
      "bulletin-paie",
      "document-fiscal",
      "document-social",
      "acte-juridique",
      "courrier",
      "autre",
    ],
  },
];

const isDocumentType = (v: unknown): v is DocumentType => DOCUMENT_TYPES.includes(v as DocumentType);

export const TICKET_CATEGORIES = ["deplacement", "carburant", "restaurant", "supermarche", "divers"] as const;
export type TicketCategory = (typeof TICKET_CATEGORIES)[number];

export const PAYMENT_METHODS = ["pro", "perso"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const INVOICE_KINDS = ["facture", "avoir"] as const;
export type InvoiceKind = (typeof INVOICE_KINDS)[number];

/** Le dossier concerné d'une facture est un tiers de cette base (client ou fournisseur). */
export const INVOICE_BASE: Partial<Record<DocumentType, "client" | "fournisseur">> = {
  "facture-client": "client",
  "facture-fournisseur": "fournisseur",
};

export const COMMENT_MAX = 255;

/* ---------- qualification enregistrée ---------- */

interface TicketDetails {
  category: TicketCategory;
  /** Montant TTC en euros. */
  amount: number;
  payment?: PaymentMethod;
}

interface InvoiceDetails {
  /** Dossier du tiers (client ou fournisseur). */
  folderId: string;
  kind: InvoiceKind;
  /** Montant TTC en euros. */
  amount: number;
  dueDate?: string;
  number?: string;
  paymentDate?: string;
  vatAmount?: number;
  netAmount?: number;
  reference?: string;
  processingDate?: string;
}

/** Dates au format AAAA-MM-JJ. `ticket` ou `invoice` selon la famille du type, jamais les deux. */
export interface Qualification {
  type: DocumentType;
  date: string;
  comment?: string;
  ticket?: TicketDetails;
  invoice?: InvoiceDetails;
}

/* ---------- brouillon du formulaire ---------- */

/** État du formulaire : tout en texte, tel que saisi. Les champs des autres familles sont gardés au changement de type. */
export interface QualificationDraft {
  type: DocumentType | "";
  /** Nom du fichier sans son extension (l'extension n'est pas modifiable). */
  baseName: string;
  date: string;
  comment: string;
  category: TicketCategory | "";
  payment: PaymentMethod | "";
  amount: string;
  folderId: string;
  invoiceKind: InvoiceKind | "";
  dueDate: string;
  invoiceNumber: string;
  paymentDate: string;
  vatAmount: string;
  netAmount: string;
  reference: string;
  processingDate: string;
}

/**
 * Erreur d'un champ du brouillon, en identifiant (l'interface la traduit : `qualification.errors.<id>`). Les erreurs
 * de calcul (`calc…`) portent sur TTC, TVA et HT d'une facture.
 */
export type DraftError =
  | "required"
  | "badAmount"
  | "badDate"
  | "chooseType"
  | "badName"
  | "commentTooLong"
  | "chooseCategory"
  | "dueBeforeDate"
  | "calcMismatch"
  | "calcNetOverGross"
  | "calcVatOverGross";

type DraftErrors = Partial<Record<keyof QualificationDraft, DraftError>>;

/** « facture.pdf » → { base: "facture", ext: ".pdf" } ; sans extension : ext vide. */
export function splitName(name: string): { base: string; ext: string } {
  const dot = name.lastIndexOf(".");
  if (dot <= 0) return { base: name, ext: "" };
  return { base: name.slice(0, dot), ext: name.slice(dot) };
}

export const formOf = (type: DocumentType | ""): QualificationForm | null => (type ? DOCUMENT_TYPE_FORM[type] : null);

const amountText = (n: number | undefined) => (n === undefined ? "" : formatAmountInput(n));

/** Brouillon initial d'un fichier : sa qualification enregistrée, ou seulement son nom. */
export function draftFromItem(item: Pick<Item, "name" | "qualification">): QualificationDraft {
  const q = item.qualification;
  const t = q?.ticket;
  const i = q?.invoice;
  return {
    type: q?.type ?? "",
    baseName: splitName(item.name).base,
    date: q?.date ?? "",
    comment: q?.comment ?? "",
    category: t?.category ?? "",
    payment: t?.payment ?? "",
    amount: amountText(t?.amount ?? i?.amount),
    folderId: i?.folderId ?? "",
    invoiceKind: i?.kind ?? "",
    dueDate: i?.dueDate ?? "",
    invoiceNumber: i?.number ?? "",
    paymentDate: i?.paymentDate ?? "",
    vatAmount: amountText(i?.vatAmount),
    netAmount: amountText(i?.netAmount),
    reference: i?.reference ?? "",
    processingDate: i?.processingDate ?? "",
  };
}

/* ---------- montants et dates ---------- */

/* Montants : lecture, écriture et règles communes de `@casier/core/amount`. */

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const isIsoDate = (v: string) => ISO_DATE.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));

/* ---------- validation ---------- */

const REQUIRED = "required";
const BAD_AMOUNT = "badAmount";
const BAD_DATE = "badDate";

/** Erreurs du brouillon, par champ. Vide : le brouillon peut être enregistré. */
export function validateDraft(d: QualificationDraft): DraftErrors {
  const errors: DraftErrors = {};
  if (!d.type) {
    errors.type = "chooseType";
    return errors;
  }
  const form = DOCUMENT_TYPE_FORM[d.type];

  if (!d.baseName.trim()) errors.baseName = REQUIRED;
  else if (/[/\\]/.test(d.baseName)) errors.baseName = "badName";
  if (!d.date) errors.date = REQUIRED;
  else if (!isIsoDate(d.date)) errors.date = BAD_DATE;
  if (d.comment.length > COMMENT_MAX) errors.comment = "commentTooLong";

  if (form !== "generique") {
    const error = amountError(d.amount, { required: true });
    if (error) errors.amount = error === "required" ? REQUIRED : BAD_AMOUNT;
  }

  if (form === "ticket" && !d.category) errors.category = "chooseCategory";

  if (form === "facture") {
    if (!d.folderId) errors.folderId = REQUIRED;
    if (!d.invoiceKind) errors.invoiceKind = REQUIRED;
    for (const key of ["dueDate", "paymentDate", "processingDate"] as const) {
      if (d[key] && !isIsoDate(d[key])) errors[key] = BAD_DATE;
    }
    if (!errors.date && !errors.dueDate && d.dueDate && d.dueDate < d.date) errors.dueDate = "dueBeforeDate";
    if (amountError(d.vatAmount)) errors.vatAmount = BAD_AMOUNT;
    if (amountError(d.netAmount)) errors.netAmount = BAD_AMOUNT;
    // Calcul TTC = HT + TVA : seulement si chaque montant est lisible (sinon son erreur propre suffit).
    if (!errors.amount && !errors.vatAmount && !errors.netAmount) Object.assign(errors, amountCalculationErrors(d));
  }
  return errors;
}

/** Champs du brouillon pour TTC, TVA et HT (noms de `completeAmounts` → champs du formulaire). */
export const BREAKDOWN_FIELDS = { gross: "amount", vat: "vatAmount", net: "netAmount" } as const;
type BreakdownField = (typeof BREAKDOWN_FIELDS)[keyof typeof BREAKDOWN_FIELDS];

/**
 * Erreurs de calcul entre TTC, TVA et HT d'une facture, sur chaque champ en cause (c'est à l'utilisateur de corriger :
 * rien n'est recalculé à sa place) :
 * - les trois saisis et HT + TVA ≠ TTC : les trois champs ;
 * - deux saisis dont la différence serait négative (HT ou TVA plus grand que le TTC) : ces deux champs.
 * Vide si les montants sont cohérents, ou s'il en manque deux.
 */
export function amountCalculationErrors(
  d: Pick<QualificationDraft, BreakdownField>,
): Partial<Record<BreakdownField, DraftError>> {
  const { error } = completeAmounts({ gross: d.amount, vat: d.vatAmount, net: d.netAmount });
  if (!error) return {};
  if (error === "mismatch") {
    const message = "calcMismatch";
    return { amount: message, vatAmount: message, netAmount: message };
  }
  // Négatif : le TTC est plus petit que l'autre montant saisi.
  const other = d.netAmount.trim() ? "netAmount" : "vatAmount";
  const message = other === "netAmount" ? "calcNetOverGross" : "calcVatOverGross";
  return { amount: message, [other]: message };
}

const optional = (v: string) => v.trim() || undefined;

/** Qualification à enregistrer, à partir d'un brouillon valide (`validateDraft` sans erreur). */
export function toQualification(d: QualificationDraft): Qualification {
  if (!d.type) throw new QualificationError("chooseType", "type");
  const form = DOCUMENT_TYPE_FORM[d.type];
  const q: Qualification = { type: d.type, date: d.date };
  const comment = optional(d.comment);
  if (comment) q.comment = comment;
  const amount = parseAmount(d.amount) ?? 0;

  if (form === "ticket" && d.category) {
    q.ticket = { category: d.category, amount, ...(d.payment ? { payment: d.payment } : {}) };
  }
  if (form === "facture" && d.invoiceKind) {
    const invoice: InvoiceDetails = { folderId: d.folderId, kind: d.invoiceKind, amount };
    const texts = { dueDate: d.dueDate, number: d.invoiceNumber, paymentDate: d.paymentDate } as const;
    for (const [key, value] of Object.entries(texts)) if (optional(value)) invoice[key as keyof typeof texts] = value;
    if (optional(d.reference)) invoice.reference = d.reference.trim();
    if (optional(d.processingDate)) invoice.processingDate = d.processingDate;
    const vat = parseAmount(d.vatAmount);
    const net = parseAmount(d.netAmount);
    if (vat !== undefined) invoice.vatAmount = vat;
    if (net !== undefined) invoice.netAmount = net;
    q.invoice = invoice;
  }
  return q;
}

/**
 * Qualification refusée par `sanitizeQualification` : `code` (identifiant d'erreur, `invalid` pour une forme
 * illisible) et `field`, le champ du brouillon en cause. Le serveur la transforme en erreur traduisible.
 */
export class QualificationError extends Error {
  constructor(
    readonly code: DraftError | "invalid",
    readonly field?: keyof QualificationDraft,
  ) {
    super(field ? `${field}: ${code}` : code);
  }
}

/**
 * Nettoie une qualification reçue par l'API : repasse par le brouillon et la validation, pour que le serveur applique
 * les mêmes règles que le formulaire. Lève une `QualificationError` si elle est invalide.
 */
export function sanitizeQualification(raw: unknown, name: string): Qualification {
  if (!raw || typeof raw !== "object") throw new QualificationError("invalid");
  const r = raw as Partial<Qualification>;
  if (!isDocumentType(r.type)) throw new QualificationError("chooseType", "type");
  const t = r.ticket;
  const i = r.invoice;
  const draft = draftFromItem({
    name,
    qualification: {
      type: r.type,
      date: String(r.date ?? ""),
      comment: typeof r.comment === "string" ? r.comment : undefined,
      ticket: t && {
        category: TICKET_CATEGORIES.includes(t.category) ? t.category : ("" as TicketCategory),
        amount: Number(t.amount),
        payment: t.payment && PAYMENT_METHODS.includes(t.payment) ? t.payment : undefined,
      },
      invoice: i && {
        folderId: String(i.folderId ?? ""),
        kind: INVOICE_KINDS.includes(i.kind) ? i.kind : ("" as InvoiceKind),
        amount: Number(i.amount),
        dueDate: str(i.dueDate),
        number: str(i.number),
        paymentDate: str(i.paymentDate),
        vatAmount: num(i.vatAmount),
        netAmount: num(i.netAmount),
        reference: str(i.reference),
        processingDate: str(i.processingDate),
      },
    },
  });
  const errors = validateDraft(draft);
  const first = (Object.entries(errors) as [keyof QualificationDraft, DraftError][])[0];
  if (first) throw new QualificationError(first[1], first[0]);
  return toQualification(draft);
}

const str = (v: unknown) => (typeof v === "string" ? v : undefined);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);

/* ---------- dossiers des tiers ---------- */

/**
 * Dossiers proposés comme « Dossier concerné » d'une facture : les tiers (sous-dossiers directs des dossiers racine
 * de la base), dans l'espace du fichier. `roots` : les dossiers racine de la base, où créer un nouveau tiers.
 */
export function invoiceFolders(items: Item[], file: Pick<Item, "space">, base: FolderBase) {
  const space = spaceOf(file);
  const live = items.filter((it) => it.type === "folder" && !it.trashedAt && spaceOf(it) === space);
  const roots = live.filter((it) => it.parentId === null && it.folderType === base);
  const rootIds = new Set(roots.map((r) => r.id));
  const folders = live
    .filter((it) => it.parentId !== null && rootIds.has(it.parentId))
    .sort((a, b) => a.name.localeCompare(b.name, "fr"));
  return { roots, folders };
}

/**
 * Retrouve le dossier d'un tiers (`@casier/tiers`) dans l'espace du fichier : par `tierId` d'abord, puis par nom
 * exact (compatibilité avec les dossiers créés avant l'ajout de `tierId`).
 */
export function folderForTier(
  items: Item[],
  file: Pick<Item, "space">,
  base: FolderBase,
  tier: { id: string; name: string },
): Item | undefined {
  const { folders } = invoiceFolders(items, file, base);
  const byId = folders.find((f) => f.tierId === tier.id);
  if (byId) return byId;
  const key = tier.name.trim().toLocaleLowerCase("fr");
  return folders.find((f) => !f.tierId && f.name.trim().toLocaleLowerCase("fr") === key);
}

/* ---------- statut d'une facture ---------- */

/**
 * « paid » : date de paiement renseignée ou paiements couvrant le montant ; « partial » : payée en partie ;
 * « overdue » : échéance passée ; « pending » : à payer.
 */
export type InvoiceStatus = "paid" | "partial" | "overdue" | "pending";

/** Somme des paiements enregistrés sur un fichier. */
export const paidAmount = (item: Pick<Item, "payments">) =>
  Math.round((item.payments ?? []).reduce((n, p) => n + p.amount, 0) * 100) / 100;

/** Statut d'une facture à la date `today` (AAAA-MM-JJ), `paid` euros déjà payés ; `null` hors facture. */
export function invoiceStatus(q: Qualification | undefined, today: string, paid = 0): InvoiceStatus | null {
  const i = q?.invoice;
  if (!i) return null;
  if (i.paymentDate || (paid > 0 && paid >= i.amount - 0.001)) return "paid";
  if (paid > 0) return "partial";
  return i.dueDate && i.dueDate < today ? "overdue" : "pending";
}

/** Une facture (pas un avoir) qui reste à payer peut recevoir un paiement. */
export const canReceivePayment = (item: Pick<Item, "qualification" | "payments">, today: string) => {
  const status = invoiceStatus(item.qualification, today, paidAmount(item));
  return item.qualification?.invoice?.kind === "facture" && status !== null && status !== "paid";
};
