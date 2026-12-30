"use client";

import Link from "next/link";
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
import {
  type CreditConditions,
  creditConditionIssues,
  creditConditionsFrom,
  creditFromInvoice,
  defaultCreditConditions,
} from "../domain/credit-conditions";
import type { Invoice } from "../domain/invoice";
import { depositCents, invoiceDueOn } from "../domain/invoice-conditions";
import type {} from "../i18n/messages";
import { CreditBlocks, CreditConditionsPreview, CreditProperties } from "./credit-conditions";
import { InvoiceConditionsForm, InvoiceConditionsPreview, InvoiceProperties } from "./invoice-conditions";

/**
 * Générateur d'avoir : le facturier avec les conditions de la facture (mêmes propriétés d'en-tête et mêmes blocs),
 * précédées de la facture d'origine et du motif, et complétées du règlement et de la précision du motif. `originId`
 * (avoir créé depuis une facture) reprend client, lignes et conditions ; `draftId` rouvre un brouillon.
 */
export function CreditEditor({
  rights,
  draftId,
  originId,
  backHref,
  onDone,
}: {
  rights: Rights;
  draftId: string | null;
  originId: string | null;
  backHref: string;
  onDone: () => void;
}) {
  const { t } = useTranslation(["factures", "facturier", "common"]);
  const locale = useLocale();
  const { invoices, save } = useInvoices();
  const { byId } = useTiers("client");
  const source = draftId
    ? invoices.find((i) => i.id === draftId && i.kind === "credit" && i.status === "draft")
    : undefined;
  const origin = originId ? invoices.find((i) => i.id === originId && i.kind === "invoice") : undefined;

  const fromInvoice = (d: SalesDocument<CreditConditions>, invoice: Invoice) =>
    creditFromInvoice(
      d,
      invoice,
      invoice.content?.customer ?? byId.get(invoice.clientId) ?? null,
      t("preview.creditOf", { number: invoice.number }),
      () => crypto.randomUUID(),
    );

  const create = (emitter: Emitter): SalesDocument<CreditConditions> => {
    if (source?.creditContent) return source.creditContent;
    const now = new Date();
    const doc = newDocument("credit", now, localDay(now), emitter, defaultCreditConditions(t("defaults.latePenalty")));
    if (source)
      return withAvailablePayment({ ...doc, issuedOn: source.issuedOn, customer: byId.get(source.clientId) ?? null });
    return withAvailablePayment(origin ? fromInvoice(doc, origin) : doc);
  };
  const { doc, update, discard, companyEmitter } = useWorkingCopy(
    "credit",
    draftId ?? (originId && `depuis-${originId}`),
    create,
  );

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
  // Remise à la forme actuelle : une copie de travail commencée avant que l'avoir reprenne les conditions de la facture.
  const conditions = creditConditionsFrom(doc?.conditions);
  const setConditions = (c: CreditConditions) => update((d) => ({ ...d, conditions: c }));
  const gross = doc ? documentTotals(doc).gross : 0;
  const allIssues = doc ? creditConditionIssues(conditions, doc.emitter, doc.issuedOn, gross) : [];
  // Erreurs affichées tout de suite : l'aperçu et la génération restent fermés tant qu'il en reste.
  const issues = new Set<string>(allIssues);

  const finish = (status: Invoice["status"]) => {
    if (!doc) return;
    const number =
      status === "draft"
        ? ""
        : nextNumber(
            "credit",
            Number(doc.issuedOn.slice(0, 4)),
            invoices.filter((i) => i.kind === "credit").map((i) => i.number),
          );
    save({
      id: source?.id ?? crypto.randomUUID(),
      kind: "credit",
      number,
      clientId: doc.customer?.id ?? "",
      issuedOn: doc.issuedOn,
      grossCents: gross,
      status,
      sentAt: null,
      paidOn: null,
      dueOn: invoiceDueOn(doc.issuedOn, conditions) || undefined,
      originInvoiceId: conditions.originInvoiceId || undefined,
      creditContent: { ...doc, conditions },
    });
    discard();
    toast.success(status === "draft" ? t("editor.draftSaved") : t("editor.generatedCredit", { number }));
    onDone();
  };

  return (
    <DocumentEditor
      doc={doc}
      update={update}
      companyEmitter={companyEmitter}
      heading={source ? t("editor.headingCreditDraft") : t("editor.headingCredit")}
      paperTitle={t("editor.paperCredit")}
      number={null}
      backHref={backHref}
      readOnly={readOnly}
      amountDueLabel={t("editor.toRefund")}
      properties={
        doc && (
          <>
            <CreditProperties
              value={conditions}
              onChange={setConditions}
              issues={issues}
              readOnly={readOnly}
              onPickOrigin={(invoice) =>
                update((d) =>
                  // Lignes déjà saisies : on garde le contenu, seule la référence change.
                  d.lines.length === 0
                    ? fromInvoice(d, invoice)
                    : {
                        ...d,
                        conditions: { ...conditions, originInvoiceId: invoice.id, originNumber: invoice.number },
                      },
                )
              }
            />
            <InvoiceProperties
              value={conditions}
              onChange={(c) => setConditions({ ...conditions, ...c })}
              issues={issues}
              readOnly={readOnly}
              issuedOn={doc.issuedOn}
              grossCents={gross}
              paidLabel={t("properties.refunded")}
              emitter={doc.emitter}
            />
          </>
        )
      }
      previewProperties={[
        ...(conditions.originNumber ? [{ label: t("preview.origin"), value: conditions.originNumber }] : []),
        ...(doc && invoiceDueOn(doc.issuedOn, conditions)
          ? [{ label: t("preview.due"), value: formatDay(invoiceDueOn(doc.issuedOn, conditions), locale) }]
          : []),
      ]}
      conditions={{
        form: () => (
          <InvoiceConditionsForm
            value={conditions}
            onChange={(c) => setConditions({ ...conditions, ...c })}
            issues={issues}
            readOnly={readOnly}
            lines={doc?.lines ?? []}
            customer={doc?.customer ?? null}
            extraBlocks={
              <CreditBlocks value={conditions} onChange={setConditions} issues={issues} readOnly={readOnly} />
            }
          />
        ),
        complete: doc !== null && allIssues.length === 0,
        preview: doc && (
          <div className="grid gap-2">
            <CreditConditionsPreview value={conditions} />
            <InvoiceConditionsPreview
              value={conditions}
              emitter={doc.emitter}
              issuedOn={doc.issuedOn}
              lines={doc.lines}
            />
          </div>
        ),
      }}
      paidCents={depositCents(conditions)}
      generateLabel={t("editor.generateCredit")}
      onSaveDraft={() => finish("draft")}
      onGenerate={() => finish("pending")}
      onRestart={() => {
        if (!companyEmitter) return;
        update(() => create(companyEmitter));
        toast(t("facturier:editor.restarted"));
      }}
    />
  );
}
