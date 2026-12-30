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

import { useQuotes } from "../application/use-quotes";
import type { Quote } from "../domain/quote";
import {
  DEFAULT_QUOTE_CONDITIONS,
  type QuoteConditions,
  quoteConditionIssues,
  quoteValidUntil,
} from "../domain/quote-conditions";
import type {} from "../i18n/messages";
import { QuoteAgreement, QuoteConditionsForm, QuoteConditionsPreview, QuoteProperties } from "./quote-conditions";

/**
 * Générateur de devis : le facturier (`DocumentEditor`) avec les conditions du devis et la validité en propriété
 * d'en-tête. `draftId` rouvre un brouillon ; « Générer » attribue le numéro (D-AAAA-NNN) et passe le devis « En
 * cours ». `onDone` : retour à la liste (l'écran choisit l'adresse).
 */
export function QuoteEditor({
  rights,
  draftId,
  backHref,
  onDone,
}: {
  rights: Rights;
  draftId: string | null;
  backHref: string;
  onDone: () => void;
}) {
  const { t } = useTranslation(["devis", "facturier", "common"]);
  const locale = useLocale();
  const { quotes, save } = useQuotes();
  const { byId } = useTiers("client");
  const source = draftId ? quotes.find((q) => q.id === draftId && q.status === "draft") : undefined;

  const create = (emitter: Emitter): SalesDocument<QuoteConditions> => {
    if (source?.content) return source.content;
    const now = new Date();
    const doc = newDocument("quote", now, localDay(now), emitter, DEFAULT_QUOTE_CONDITIONS);
    // Brouillon de démonstration (sans contenu) : on reprend au moins son client et sa date.
    return withAvailablePayment(
      source ? { ...doc, issuedOn: source.issuedOn, customer: byId.get(source.clientId) ?? null } : doc,
    );
  };
  const { doc, update, discard, companyEmitter } = useWorkingCopy("quote", draftId, create);

  // Un brouillon introuvable (supprimé, déjà généré) : rien à rouvrir. Attendre le chargement des devis.
  if (draftId && quotes.length > 0 && !source) {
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
  const conditions = doc?.conditions ?? DEFAULT_QUOTE_CONDITIONS;
  const setConditions = (c: QuoteConditions) => update((d) => ({ ...d, conditions: c }));
  const validUntil = doc ? quoteValidUntil(doc.issuedOn, conditions) : "";
  const allIssues = doc ? quoteConditionIssues(conditions, doc.emitter) : [];
  // Erreurs affichées tout de suite : l'aperçu et la génération restent fermés tant qu'il en reste.
  const issues = new Set<string>(allIssues);

  const finish = (status: Quote["status"]) => {
    if (!doc) return;
    const number =
      status === "draft"
        ? ""
        : nextNumber(
            "quote",
            Number(doc.issuedOn.slice(0, 4)),
            quotes.map((q) => q.number),
          );
    save({
      id: source?.id ?? crypto.randomUUID(),
      number,
      clientId: doc.customer?.id ?? "",
      issuedOn: doc.issuedOn,
      validUntil,
      grossCents: documentTotals(doc).gross,
      status,
      sentAt: null,
      content: doc,
    });
    discard();
    if (status === "draft") toast.success(t("editor.draftSaved"));
    else toast.success(t("editor.generated", { number }));
    onDone();
  };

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
          <QuoteProperties
            value={conditions}
            onChange={setConditions}
            issues={issues}
            readOnly={readOnly}
            issuedOn={doc.issuedOn}
            emitter={doc.emitter}
          />
        )
      }
      previewProperties={doc ? [{ label: t("preview.validUntil"), value: formatDay(validUntil, locale) }] : []}
      conditions={{
        form: () =>
          doc && (
            <QuoteConditionsForm
              value={conditions}
              onChange={setConditions}
              issues={issues}
              readOnly={readOnly}
              lines={doc.lines}
              customer={doc.customer}
            />
          ),
        complete: doc !== null && allIssues.length === 0,
        preview: doc && <QuoteConditionsPreview value={conditions} emitter={doc.emitter} lines={doc.lines} />,
        previewFooter: <QuoteAgreement />,
      }}
      generateLabel={t("editor.generate")}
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
