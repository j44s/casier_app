"use client";

import { Sparkles } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { useTiers } from "@casier/tiers/application/use-tiers";
import { formatDay, localDay } from "@casier/core/dates";
import type { Rights } from "@casier/core/services";
import { useWorkingCopy } from "@casier/facturier/application/use-working-copy";
import {
  documentTotals,
  type Emitter,
  newDocument,
  nextNumber,
  type SalesDocument,
  withAvailablePayment,
} from "@casier/facturier/domain/sales-document";
import type {} from "@casier/facturier/i18n/messages";
import { DocumentEditor } from "@casier/facturier/ui/document-editor";
import { Button } from "@casier/ui/components/button";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";

import { useInvoices } from "../application/use-invoices";
import type { Invoice } from "../domain/invoice";
import {
  conditionsForCustomer,
  defaultInvoiceConditions,
  depositCents,
  type InvoiceConditions,
  invoiceConditionIssues,
  invoiceDueOn,
  type InvoiceSeed,
} from "../domain/invoice-conditions";
import type {} from "../i18n/messages";
import { InvoiceConditionsForm, InvoiceConditionsPreview, InvoiceProperties } from "./invoice-conditions";

/**
 * Générateur de facture : le facturier (`DocumentEditor`) avec l'échéance, les moyens de paiement et l'acompte en
 * propriétés d'en-tête, et les autres conditions en blocs repliés. Préremplissage : `seed` (devis accepté, fourni
 * par l'écran), puis, au choix du client, sa fiche et sa dernière facture. `draftId` rouvre un brouillon.
 */
export function InvoiceEditor({
  rights,
  draftId,
  seed,
  backHref,
  onDone,
}: {
  rights: Rights;
  draftId: string | null;
  seed?: InvoiceSeed;
  backHref: string;
  onDone: () => void;
}) {
  const { t } = useTranslation(["factures", "facturier", "common"]);
  const locale = useLocale();
  const { invoices, save } = useInvoices();
  const { byId } = useTiers("client");
  const [lastUsed, setLastUsed] = useState<string | null>(null);
  const source = draftId
    ? invoices.find((i) => i.id === draftId && i.kind === "invoice" && i.status === "draft")
    : undefined;

  /** Dernière facture rédigée pour ce client (conditions reprises). */
  const lastInvoiceOf = (clientId: string) =>
    invoices
      .filter((i) => i.kind === "invoice" && i.status !== "draft" && i.clientId === clientId && i.content)
      .sort((a, b) => b.issuedOn.localeCompare(a.issuedOn))[0];

  const create = (emitter: Emitter): SalesDocument<InvoiceConditions> => {
    if (source?.content) return source.content;
    const now = new Date();
    const doc = newDocument(
      "invoice",
      now,
      localDay(now),
      emitter,
      defaultInvoiceConditions(t("defaults.latePenalty")),
    );
    if (source)
      return withAvailablePayment({ ...doc, issuedOn: source.issuedOn, customer: byId.get(source.clientId) ?? null });
    if (!seed) return withAvailablePayment(doc);
    const withCustomer = seed.customer
      ? {
          ...doc,
          customer: seed.customer,
          conditions: conditionsForCustomer(
            doc.conditions,
            seed.customer,
            lastInvoiceOf(seed.customer.id)?.content?.conditions,
          ),
        }
      : doc;
    return withAvailablePayment({
      ...withCustomer,
      lines: seed.lines,
      globalDiscount: seed.globalDiscount,
      conditions: {
        ...withCustomer.conditions,
        paymentMethod: seed.paymentMethod ?? withCustomer.conditions.paymentMethod,
        ...(seed.deliveryAddress && { otherDeliveryAddress: true, deliveryAddress: seed.deliveryAddress }),
      },
    });
  };
  const { doc, update, discard, companyEmitter } = useWorkingCopy("invoice", draftId, create);

  if (draftId && invoices.length > 0 && !source) {
    return (
      <div className="mx-auto grid max-w-md justify-items-center gap-2 py-24 text-center">
        <p className="font-medium">{t("editor.notFound")}</p>
        <p className="text-muted-foreground text-sm">{t("editor.notFoundDescription")}</p>
        <Button variant="outline" className="mt-2" render={<Link href={backHref} />} nativeButton={false}>
          {t("editor.backToList")}
        </Button>
      </div>
    );
  }

  const readOnly = !rights.create;
  const conditions = doc?.conditions ?? defaultInvoiceConditions("");
  const setConditions = (c: InvoiceConditions) => update((d) => ({ ...d, conditions: c }));
  const gross = doc ? documentTotals(doc).gross : 0;
  const allIssues = doc ? invoiceConditionIssues(conditions, doc.emitter, doc.issuedOn, gross) : [];
  // Erreurs affichées tout de suite : l'aperçu et la génération restent fermés tant qu'il en reste.
  const issues = new Set<string>(allIssues);

  const finish = (status: Invoice["status"]) => {
    if (!doc) return;
    const number =
      status === "draft"
        ? ""
        : nextNumber(
            "invoice",
            Number(doc.issuedOn.slice(0, 4)),
            invoices.filter((i) => i.kind === "invoice").map((i) => i.number),
          );
    // Tout est déjà payé : la facture naît encaissée.
    const fullyPaid = status === "pending" && gross > 0 && depositCents(conditions) >= gross;
    save({
      id: source?.id ?? crypto.randomUUID(),
      kind: "invoice",
      number,
      clientId: doc.customer?.id ?? "",
      issuedOn: doc.issuedOn,
      grossCents: gross,
      status: fullyPaid ? "paid" : status,
      sentAt: null,
      paidOn: fullyPaid ? doc.issuedOn : null,
      dueOn: invoiceDueOn(doc.issuedOn, conditions) || undefined,
      content: doc,
    });
    discard();
    toast.success(status === "draft" ? t("editor.draftSaved") : t("editor.generated", { number }));
    onDone();
  };

  const notices = doc && (
    <>
      {seed && !source && (
        <p className="text-muted-foreground flex items-center gap-2 text-xs">
          <Sparkles className="size-3.5" /> {t("editor.fromQuote", { number: seed.sourceNumber })}
        </p>
      )}
      {lastUsed && (
        <p className="text-muted-foreground flex items-center gap-2 text-xs">
          <Sparkles className="size-3.5" /> {t("editor.fromLastInvoice", { number: lastUsed })}
        </p>
      )}
    </>
  );

  return (
    <DocumentEditor
      doc={doc}
      update={update}
      companyEmitter={companyEmitter}
      heading={source ? t("editor.headingDraft") : t("editor.heading")}
      paperTitle={t("editor.paper")}
      number={null}
      backHref={backHref}
      readOnly={readOnly}
      properties={
        doc && (
          <InvoiceProperties
            value={conditions}
            onChange={setConditions}
            issues={issues}
            readOnly={readOnly}
            issuedOn={doc.issuedOn}
            grossCents={gross}
            emitter={doc.emitter}
          />
        )
      }
      notice={notices}
      previewProperties={
        doc && invoiceDueOn(doc.issuedOn, conditions)
          ? [{ label: t("preview.due"), value: formatDay(invoiceDueOn(doc.issuedOn, conditions), locale) }]
          : []
      }
      conditions={{
        form: () => (
          <InvoiceConditionsForm
            value={conditions}
            onChange={setConditions}
            issues={issues}
            readOnly={readOnly}
            lines={doc?.lines ?? []}
            customer={doc?.customer ?? null}
          />
        ),
        complete: doc !== null && allIssues.length === 0,
        preview: doc && (
          <InvoiceConditionsPreview
            value={conditions}
            emitter={doc.emitter}
            issuedOn={doc.issuedOn}
            lines={doc.lines}
          />
        ),
      }}
      paidCents={depositCents(conditions)}
      onCustomerChange={(d, customer) => {
        if (!customer) return d;
        const last = lastInvoiceOf(customer.id);
        setLastUsed(last?.number ?? null);
        return withAvailablePayment({
          ...d,
          conditions: conditionsForCustomer(d.conditions, customer, last?.content?.conditions),
        });
      }}
      generateLabel={t("editor.generate")}
      onSaveDraft={() => finish("draft")}
      onGenerate={() => finish("pending")}
      onRestart={() => {
        if (!companyEmitter) return;
        update(() => create(companyEmitter));
        setLastUsed(null);
        toast(t("facturier:editor.restarted"));
      }}
    />
  );
}
