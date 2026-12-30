import type { PaymentMeans } from "@casier/banque/domain/payment";

import type { Item } from "./item";
import type { DocumentType, Qualification } from "./qualification";

/*
 * Journal d'activité d'un fichier (onglet « Activités » du viewer, docs/adr/0008). Les événements sont écrits par le
 * serveur à chaque action (dépôt, qualification, modification, envoi…), jamais par le navigateur. Le domaine ne
 * contient pas de texte : l'interface traduit `kind` et les identifiants de champs.
 */

/** Champs d'une qualification, tels qu'ils apparaissent dans une modification. */
const QUALIFICATION_FIELDS = [
  "type",
  "date",
  "comment",
  "category",
  "payment",
  "folder",
  "invoiceKind",
  "amount",
  "netAmount",
  "vatAmount",
  "dueDate",
  "number",
  "paymentDate",
  "reference",
  "processingDate",
] as const;
export type QualificationField = (typeof QUALIFICATION_FIELDS)[number];

/** Valeur brute d'un champ : montant en euros, date AAAA-MM-JJ, identifiant (type, catégorie…) ou texte. */
export type FieldValue = string | number;

/** Un champ modifié ; `from` absent : ajouté, `to` absent : effacé. */
export type FieldChange = { field: QualificationField; from?: FieldValue; to?: FieldValue };

/** Pièce jointe de l'email : le fichier lui-même, ou un lien de téléchargement. */
export type EmailAttachment = "file" | "link";

type ActivityBase = {
  id: string;
  itemId: string;
  at: number;
  /** Compte à l'origine de l'action (absent pour une action automatique). */
  by?: string;
  /** Nom de ce compte, ajouté par le serveur à la lecture. */
  byName?: string;
};

export type Activity = ActivityBase &
  (
    | { kind: "deposited" }
    /** Créé par la découpe d'un PDF (`from` : nom de l'original). */
    | { kind: "split"; from: string }
    | { kind: "qualified"; type: DocumentType }
    | { kind: "updated"; changes: FieldChange[] }
    | { kind: "unqualified" }
    /** Facture : date de paiement renseignée, ou paiement enregistré (moyen ; `via` : déclaré ou virement Bridge). */
    | { kind: "paid"; date: string; amount?: number; means?: PaymentMeans; via?: "manual" | "bridge" }
    | { kind: "renamed"; from: string; to: string }
    /** Chemins : noms des dossiers depuis la racine de l'espace. */
    | { kind: "moved"; from: string[]; to: string[] }
    | { kind: "seen" }
    | { kind: "unseen" }
    | { kind: "emailed"; to: string[]; subject: string; attachment: EmailAttachment }
    | { kind: "trashed" }
    | { kind: "restored"; location: string }
  );

export type ActivityKind = Activity["kind"];

/** Une activité sans les champs communs (ce que fournit l'appelant ; le serveur ajoute id, date, auteur). */
export type ActivityInput = Activity extends infer A
  ? A extends Activity
    ? Omit<A, keyof ActivityBase>
    : never
  : never;

/** Filtres de l'onglet « Activités ». */
export const ACTIVITY_FILTERS = ["all", "changes", "emails", "payments"] as const;
export type ActivityFilter = (typeof ACTIVITY_FILTERS)[number];

const FILTER_KINDS: Record<Exclude<ActivityFilter, "all">, readonly ActivityKind[]> = {
  // « Document vu » / « non vu » : changement d'état du document, rangé avec les modifications.
  changes: ["qualified", "updated", "unqualified", "renamed", "moved", "seen", "unseen"],
  emails: ["emailed"],
  payments: ["paid"],
};

export const matchesFilter = (a: Activity, filter: ActivityFilter) =>
  filter === "all" || FILTER_KINDS[filter].includes(a.kind);

/* ---------- comparaison de deux qualifications ---------- */

/** Qualification à plat : un champ, une valeur (les champs vides sont absents). */
function flatten(
  q: Qualification | undefined,
  folderName: (id: string) => string,
): Partial<Record<QualificationField, FieldValue>> {
  if (!q) return {};
  const t = q.ticket;
  const i = q.invoice;
  const flat: Partial<Record<QualificationField, FieldValue | undefined>> = {
    type: q.type,
    date: q.date,
    comment: q.comment,
    category: t?.category,
    payment: t?.payment,
    amount: t?.amount ?? i?.amount,
    folder: i ? folderName(i.folderId) : undefined,
    invoiceKind: i?.kind,
    netAmount: i?.netAmount,
    vatAmount: i?.vatAmount,
    dueDate: i?.dueDate,
    number: i?.number,
    paymentDate: i?.paymentDate,
    reference: i?.reference,
    processingDate: i?.processingDate,
  };
  return Object.fromEntries(Object.entries(flat).filter(([, v]) => v !== undefined && v !== "")) as Partial<
    Record<QualificationField, FieldValue>
  >;
}

/**
 * Champs qui diffèrent entre deux qualifications, dans l'ordre de `QUALIFICATION_FIELDS`. Le dossier d'une facture
 * est comparé par son nom (`folderName`), pour rester lisible si le dossier disparaît ensuite.
 */
function diffQualification(
  before: Qualification | undefined,
  after: Qualification | undefined,
  folderName: (id: string) => string = (id) => id,
): FieldChange[] {
  const a = flatten(before, folderName);
  const b = flatten(after, folderName);
  return QUALIFICATION_FIELDS.flatMap((field) => {
    if (a[field] === b[field]) return [];
    const change: FieldChange = { field };
    if (a[field] !== undefined) change.from = a[field];
    if (b[field] !== undefined) change.to = b[field];
    return [change];
  });
}

/**
 * Activités d'une modification de qualification : première qualification, retrait, ou champs modifiés ; plus un
 * paiement quand la date de paiement d'une facture apparaît ou change.
 */
export function qualificationActivities(
  before: Qualification | undefined,
  after: Qualification | undefined,
  folderName?: (id: string) => string,
): ActivityInput[] {
  if (!after) return before ? [{ kind: "unqualified" }] : [];
  const out: ActivityInput[] = [];
  if (!before) out.push({ kind: "qualified", type: after.type });
  else {
    const changes = diffQualification(before, after, folderName);
    if (changes.length) out.push({ kind: "updated", changes });
  }
  const paid = after.invoice?.paymentDate;
  if (paid && paid !== before?.invoice?.paymentDate)
    out.push({ kind: "paid", date: paid, amount: after.invoice?.amount });
  return out;
}

/**
 * Activités d'un fichier, de la plus récente à la plus ancienne. Un fichier déposé avant l'existence du journal reçoit
 * un dépôt reconstitué à partir de sa date et de son auteur.
 */
export function withDeposit(events: Activity[], item: Pick<Item, "id" | "createdAt" | "createdBy">): Activity[] {
  const sorted = events.filter((e) => e.itemId === item.id).sort((x, y) => y.at - x.at);
  if (sorted.some((e) => e.kind === "deposited" || e.kind === "split")) return sorted;
  return [
    ...sorted,
    { id: `deposit-${item.id}`, itemId: item.id, at: item.createdAt, by: item.createdBy, kind: "deposited" },
  ];
}
