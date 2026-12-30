import type { PaymentMeans } from "@casier/banque/domain/payment";

import type { Activity, ActivityFilter, ActivityKind } from "./activity";
import type { Item } from "./item";
import { type DocumentType, invoiceStatus, paidAmount } from "./qualification";

/*
 * Cycle de vie d'un document (onglet « Activités » du viewer, vue « Cycle de vie ») : les grandes étapes, faites,
 * en cours ou à venir, au lieu du journal complet. Calculé à partir du fichier (qualification, paiements, dates) et
 * de son journal (dates et auteurs) : rien de plus n'est enregistré. Pas de texte : l'interface traduit les `id`.
 */

/** Sens du document : facture fournisseur (on paie), facture client (on encaisse), autre pièce. */
type LifecycleFlow = "payable" | "receivable" | "document";

type StepId = "received" | "classified" | "due" | "settled" | "processed" | "seen";
type StepState = "done" | "current" | "todo";

export type LifecycleStep = {
  id: StepId;
  state: StepState;
  /** Moment de l'étape, d'après le journal (ms). */
  at?: number;
  /** Jour de l'étape quand il vient d'un champ du document (AAAA-MM-JJ : paiement, traitement). */
  day?: string;
  /** Auteur, d'après le journal. */
  byName?: string;
  /** Réception : créé par la découpe de ce fichier. */
  splitFrom?: string;
  /** Classement : type de document. */
  type?: DocumentType;
  /** Échéance et reste à régler (factures). */
  dueDate?: string;
  overdue?: boolean;
  remaining?: number;
  /** Déjà réglé (paiements enregistrés, en euros). */
  paid?: number;
  /** Règlement : dernier paiement enregistré. */
  amount?: number;
  means?: PaymentMeans;
  via?: "manual" | "bridge";
  /** Filtre du journal qui détaille l'étape. */
  journal?: Exclude<ActivityFilter, "all">;
};

export type Lifecycle = {
  flow: LifecycleFlow;
  steps: LifecycleStep[];
  /** Dans la corbeille : depuis quand, et par qui. */
  trashed?: { at: number; byName?: string };
};

/** Étapes du document à la date `today` (AAAA-MM-JJ) ; `activities` : son journal, dans n'importe quel ordre. */
export function lifecycleOf(item: Item, activities: readonly Activity[], today: string): Lifecycle {
  const sorted = [...activities].sort((a, b) => a.at - b.at);
  const latest = <K extends ActivityKind>(kind: K) =>
    sorted.findLast((a): a is Extract<Activity, { kind: K }> => a.kind === kind);
  const origin = sorted.find((a) => a.kind === "deposited" || a.kind === "split");

  const q = item.qualification;
  const invoice = q?.invoice;
  const flow: LifecycleFlow =
    invoice?.kind === "facture" ? (q!.type === "facture-client" ? "receivable" : "payable") : "document";

  const steps: (Omit<LifecycleStep, "state"> & { done: boolean })[] = [
    {
      id: "received",
      done: true,
      at: origin?.at ?? item.createdAt,
      byName: origin?.byName,
      splitFrom: origin?.kind === "split" ? origin.from : undefined,
    },
    {
      id: "classified",
      done: Boolean(q),
      ...(q && { at: latest("qualified")?.at, byName: latest("qualified")?.byName, type: q.type }),
      journal: "changes",
    },
  ];

  if (flow !== "document" && invoice) {
    const paid = paidAmount(item);
    const status = invoiceStatus(q, today, paid);
    const payment = item.payments?.at(-1);
    const paidActivity = latest("paid");
    steps.push(
      {
        id: "due",
        done: status === "paid",
        dueDate: invoice.dueDate,
        overdue: status === "overdue",
        remaining: Math.max(0, Math.round((invoice.amount - paid) * 100) / 100),
        paid,
        journal: "payments",
      },
      {
        id: "settled",
        done: status === "paid",
        ...(status === "paid" && {
          day: invoice.paymentDate ?? payment?.date,
          at: paidActivity?.at,
          byName: paidActivity?.byName,
          amount: payment?.amount,
          means: payment?.means,
          via: payment?.via,
        }),
        journal: "payments",
      },
    );
  }

  if (invoice) {
    // Facture ou avoir : la date de traitement est renseignée par le cabinet.
    steps.push({ id: "processed", done: Boolean(invoice.processingDate), day: invoice.processingDate });
  } else {
    // Autre pièce : pas de traitement suivi, la dernière étape est la lecture (« Document vu »).
    const seen = item.seenAt ? latest("seen") : undefined;
    steps.push({ id: "seen", done: Boolean(item.seenAt), at: item.seenAt, byName: seen?.byName, journal: "changes" });
  }

  // L'étape en cours est la première qui n'est pas faite ; les suivantes sont à venir.
  const current = steps.findIndex((s) => !s.done);
  const trashed = item.trashedAt ? latest("trashed") : undefined;
  return {
    flow,
    steps: steps.map(({ done, ...s }, i) => ({ ...s, state: done ? "done" : i === current ? "current" : "todo" })),
    ...(item.trashedAt && { trashed: { at: item.trashedAt, byName: trashed?.byName } }),
  };
}
