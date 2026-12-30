"use client";

import { FileQuestion, HandCoins, Pencil, Send } from "lucide-react";
import type * as React from "react";

import { localDay } from "@casier/core/dates";
import { Badge } from "@casier/ui/components/badge";
import { Button } from "@casier/ui/components/button";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { useItems } from "../../../application/use-items";
import { extension } from "../../../domain/format";
import type { Item } from "../../../domain/item";
import { invoiceStatus, type InvoiceStatus, paidAmount } from "../../../domain/qualification";
import { pathTo } from "../../../domain/tree";
import { accountName, useFormatters } from "./use-formatters";
import { useDocumentLabels } from "../../use-labels";

/** Sections de la fiche ; chacune ouvre le formulaire sur son premier champ (suffixe d'id du formulaire). */
export type InfoSection = "document" | "invoice" | "ticket" | "payment" | "comment";
export const SECTION_FOCUS: Record<InfoSection, string> = {
  document: "name",
  invoice: "amount",
  ticket: "amount",
  payment: "paid",
  comment: "comment",
};

/** Paiement d'une facture : virement Bridge (« pay ») ou déclaration d'un paiement fait ailleurs (« declare »). */
export type PaymentAction = "pay" | "declare";

const STATUS_CLASS: Record<InvoiceStatus, string> = {
  paid: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
  partial: "bg-sky-500/15 text-sky-700 dark:text-sky-400",
  overdue: "bg-destructive/10 text-destructive",
  pending: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
};

/**
 * Onglet « Informations » : fiche en lecture seule du document (qualification, puis fichier). « Modifier » et le
 * crayon de chaque section ouvrent le formulaire de qualification (`onEdit`), sur la section choisie.
 */
export function InfoTab({
  item,
  editable,
  onEdit,
  onPay,
}: {
  item: Item;
  editable: boolean;
  onEdit: (section?: InfoSection) => void;
  /** Facture à payer et droit de payer : boutons « Payer » et « Déclarer un paiement ». */
  onPay?: (action: PaymentAction) => void;
}) {
  const { t } = useTranslation(["documents", "common", "banque"]);
  const labels = useDocumentLabels();
  const f = useFormatters();
  const { map } = useItems();
  const q = item.qualification;
  const ticket = q?.ticket;
  const invoice = q?.invoice;
  const paid = paidAmount(item);
  const status = invoiceStatus(q, localDay(new Date()), paid);
  const payments = item.payments ?? [];
  // Facture client : on encaisse au lieu de payer (libellés `…_receivable`).
  const context = q?.type === "facture-client" ? "receivable" : undefined;
  const folderName = invoice && (map.get(invoice.folderId)?.name ?? "?");
  const location = pathTo(map, item.parentId)
    .map((p) => p.name)
    .join(" / ");
  const edit = editable ? onEdit : undefined;

  return (
    <div className="grid content-start gap-6 px-5 py-5">
      {!q ? (
        <div className="bg-muted/40 grid justify-items-start gap-3 rounded-xl border border-dashed p-5">
          <FileQuestion className="text-muted-foreground size-6" />
          <div className="grid gap-1">
            <p className="font-medium">{t("info.notQualified")}</p>
            <p className="text-muted-foreground text-sm">
              {editable ? t("info.notQualifiedHint") : t("info.notQualifiedReadOnly")}
            </p>
          </div>
          {editable && <Button onClick={() => onEdit()}>{t("info.qualify")}</Button>}
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{labels.documentType(q.type, ticket?.category)}</Badge>
            {status && <Badge className={STATUS_CLASS[status]}>{t(`info.status.${status}`, { context })}</Badge>}
            {invoice?.kind === "avoir" && <Badge variant="outline">{t("info.credit")}</Badge>}
            <span className="flex-1" />
            {editable && (
              <Button variant="outline" size="sm" onClick={() => onEdit()}>
                <Pencil /> {t("info.edit")}
              </Button>
            )}
          </div>

          {(invoice || ticket) && (
            <div className="bg-muted/50 grid gap-1 rounded-xl p-4">
              <span className="text-muted-foreground text-xs">{t("fields.amount")}</span>
              <span className="text-2xl font-semibold tabular-nums">{f.amount((invoice ?? ticket)!.amount)}</span>
              {invoice && (invoice.netAmount !== undefined || invoice.vatAmount !== undefined) && (
                <span className="text-muted-foreground text-xs tabular-nums">
                  {[
                    invoice.netAmount !== undefined && t("info.net", { amount: f.amount(invoice.netAmount) }),
                    invoice.vatAmount !== undefined && t("info.vat", { amount: f.amount(invoice.vatAmount) }),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              )}
              {invoice && status === "partial" && (
                <span className="text-xs text-sky-700 dark:text-sky-400">
                  {t("info.remaining", { amount: f.amount(invoice.amount - paid), context })}
                </span>
              )}
              {invoice && ((status === "paid" && invoice.paymentDate) || (status !== "paid" && invoice.dueDate)) && (
                <span
                  className={cn("text-xs", {
                    "text-destructive": status === "overdue",
                    "text-muted-foreground": status !== "overdue",
                  })}
                >
                  {status === "paid"
                    ? t("info.paidOn", { date: f.day(invoice.paymentDate!), context })
                    : status === "overdue"
                      ? t("info.overdueSince", { date: f.day(invoice.dueDate!) })
                      : t("info.dueOn", { date: f.day(invoice.dueDate!) })}
                </span>
              )}
              {onPay && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {q.type === "facture-fournisseur" && (
                    <Button size="sm" onClick={() => onPay("pay")}>
                      <Send /> {t("info.pay")}
                    </Button>
                  )}
                  <Button size="sm" variant="outline" onClick={() => onPay("declare")}>
                    <HandCoins /> {t("info.declarePayment", { context })}
                  </Button>
                </div>
              )}
            </div>
          )}

          <Section title={t("info.sections.document")} onEdit={edit && (() => edit("document"))}>
            <Row label={t("fields.type")} value={labels.documentType(q.type, ticket?.category)} />
            <Row label={t("fields.name")} value={item.name} />
            <Row label={t("fields.date")} value={f.day(q.date)} />
          </Section>

          {invoice && (
            <Section title={t("info.sections.invoice")} onEdit={edit && (() => edit("invoice"))}>
              <Row label={t("fields.folder")} value={folderName} />
              <Row label={t("fields.invoiceKind")} value={f.fieldValue("invoiceKind", invoice.kind)} />
              <Row label={t("fields.number")} value={invoice.number} />
              <Row label={t("fields.dueDate")} value={invoice.dueDate && f.day(invoice.dueDate)} />
              <Row label={t("fields.reference")} value={invoice.reference} />
            </Section>
          )}

          {invoice && (
            <Section title={t("info.sections.payment")} onEdit={edit && (() => edit("payment"))}>
              <Row label={t("fields.paymentDate")} value={invoice.paymentDate && f.day(invoice.paymentDate)} />
              <Row label={t("fields.processingDate")} value={invoice.processingDate && f.day(invoice.processingDate)} />
              {payments.length > 0 && (
                <Row
                  label={t("info.payments")}
                  value={
                    <ul className="grid gap-1">
                      {payments.map((p) => (
                        <li key={p.id}>
                          {f.day(p.date)}
                          <span className="text-muted-foreground block text-xs">
                            {t("info.paymentBy", {
                              amount: f.amount(p.amount),
                              means: p.via === "bridge" ? t("info.viaBridge") : t(`banque:means.${p.means}`),
                            })}
                          </span>
                        </li>
                      ))}
                    </ul>
                  }
                />
              )}
            </Section>
          )}

          {ticket && (
            <Section title={t("info.sections.ticket")} onEdit={edit && (() => edit("ticket"))}>
              <Row label={t("fields.category")} value={f.fieldValue("category", ticket.category)} />
              <Row label={t("fields.payment")} value={ticket.payment && f.fieldValue("payment", ticket.payment)} />
            </Section>
          )}

          <Section title={t("info.sections.comment")} onEdit={edit && (() => edit("comment"))}>
            {q.comment ? (
              <p className="text-sm whitespace-pre-line">{q.comment}</p>
            ) : (
              <p className="text-muted-foreground text-sm">{t("common:states.notProvided")}</p>
            )}
          </Section>
        </>
      )}

      <Section title={t("info.sections.file")}>
        <Row label={t("info.file.format")} value={extension(item.name).toUpperCase() || item.mime} />
        <Row label={t("info.file.size")} value={labels.bytes(item.size)} />
        <Row label={t("info.file.location")} value={location} />
        <Row
          label={t("info.file.deposited")}
          value={t("info.file.byOn", {
            date: f.stamp(item.createdAt),
            name: accountName(item.createdBy) ?? t("activity.automatic"),
          })}
        />
        <Row label={t("info.file.modified")} value={f.stamp(item.updatedAt)} />
        {item.seenAt && (
          <Row
            label={t("info.file.seen")}
            value={t("info.file.byOn", { date: f.stamp(item.seenAt), name: accountName(item.seenBy) ?? "?" })}
          />
        )}
      </Section>
    </div>
  );
}

function Section({ title, onEdit, children }: { title: string; onEdit?: () => void; children: React.ReactNode }) {
  const { t } = useTranslation("documents");
  return (
    <section className="group/section grid gap-2 border-t pt-4">
      <div className="flex min-h-7 items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{title}</h3>
        {onEdit && (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onEdit}
            aria-label={t("info.editSection", { section: title })}
            title={t("info.editSection", { section: title })}
            className="text-muted-foreground opacity-60 group-hover/section:opacity-100 focus-visible:opacity-100"
          >
            <Pencil />
          </Button>
        )}
      </div>
      <div className="grid gap-1.5">{children}</div>
    </section>
  );
}

function Row({ label, value }: { label: string; value?: React.ReactNode }) {
  const { t } = useTranslation("common");
  return (
    <dl className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={cn("min-w-0 break-words", { "font-medium": value, "text-muted-foreground": !value })}>
        {value || t("states.notProvided")}
      </dd>
    </dl>
  );
}
