"use client";

import { ArrowLeft, CircleCheck, X } from "lucide-react";
import type * as React from "react";
import { useEffect, useId, useMemo, useState } from "react";

import { Badge } from "@casier/ui/components/badge";
import { Button } from "@casier/ui/components/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
} from "@casier/ui/components/input-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@casier/ui/components/select";
import { Textarea } from "@casier/ui/components/textarea";
import { useAmountBreakdown } from "@casier/ui/hooks/use-amount-breakdown";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { useQualify } from "../../../application/use-qualification";
import type { Item } from "../../../domain/item";
import {
  amountCalculationErrors,
  BREAKDOWN_FIELDS,
  COMMENT_MAX,
  draftFromItem,
  formOf,
  INVOICE_KINDS,
  type InvoiceKind,
  PAYMENT_METHODS,
  type PaymentMethod,
  splitName,
  TICKET_CATEGORIES,
  type TicketCategory,
  validateDraft,
} from "../../../domain/qualification";
import { useDocumentLabels } from "../../use-labels";
import { InvoiceFolderField } from "./invoice-folder-field";
import {
  AmountField,
  type AmountKey,
  Choices,
  DateField,
  Field,
  Section,
  type SetQualificationField,
  TextField,
  TypeField,
} from "./qualification-fields";

type QualificationPanelProps = {
  item: Item;
  editable: boolean;
  /** Prévient le viewer quand le formulaire a des modifications non enregistrées. */
  onDirtyChange: (dirty: boolean) => void;
  onBack?: () => void;
  focus?: string;
};

/**
 * Panneau latéral du viewer : qualification du document. D'abord le seul « Type de document », puis le formulaire de
 * la famille du type (facture, ticket de caisse ou générique). Sans droit de modification : lecture seule.
 * Hors dépôt, c'est le mode « Modifier » des onglets (`ui/panel/document-panel.tsx`) : `onBack` y ramène (Annuler,
 * flèche, ou après un enregistrement réussi) et `focus` ouvre le formulaire sur un champ (suffixe de son id).
 */
export function QualificationPanel({ item, editable, onDirtyChange, onBack, focus }: QualificationPanelProps) {
  const { t } = useTranslation(["documents", "common"]);
  const labels = useDocumentLabels();
  const saved = useMemo(() => draftFromItem(item), [item]);
  const [draft, setDraft] = useState(saved);
  const [submitted, setSubmitted] = useState(false);
  const { save, saving } = useQualify();
  const formId = useId();

  useEffect(() => {
    setDraft(saved);
    setSubmitted(false);
  }, [saved]);

  useEffect(() => {
    if (!focus) return;
    const frame = requestAnimationFrame(() => {
      const el = document.getElementById(`${formId}-${focus}`);
      el?.scrollIntoView({ block: "center" });
      el?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [focus, formId]);

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(saved), [draft, saved]);
  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);

  const errors = useMemo(() => validateDraft(draft), [draft]);
  const isInvoice = formOf(draft.type) === "facture";
  const calcErrors = isInvoice ? amountCalculationErrors(draft) : {};
  const shown: typeof errors = submitted ? errors : calcErrors;
  const breakdown = useAmountBreakdown({
    gross: draft.amount,
    vat: draft.vatAmount,
    net: draft.netAmount,
  });
  const suggestionFor = (field: AmountKey) =>
    isInvoice && breakdown.computed && BREAKDOWN_FIELDS[breakdown.computed] === field
      ? breakdown[breakdown.computed]
      : undefined;
  const set: SetQualificationField = (key, value) => setDraft((d) => ({ ...d, [key]: value }));
  const form = formOf(draft.type);
  const ext = splitName(item.name).ext;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length > 0) {
      requestAnimationFrame(() =>
        document.querySelector<HTMLElement>(`[data-form="${formId}"] [aria-invalid="true"]`)?.focus(),
      );
      return;
    }
    if (await save(item, draft)) {
      setSubmitted(false);
      onDirtyChange(false);
      onBack?.();
    }
  };

  const cancel = () => {
    setDraft(saved);
    if (onBack) {
      onDirtyChange(false);
      onBack();
    }
  };

  return (
    <aside
      aria-label={t("panel.label")}
      className="bg-background text-foreground flex h-full min-h-0 w-full flex-col sm:border-l"
    >
      <div className="flex items-center gap-2 border-b px-5 py-4">
        {onBack && (
          <Button
            variant="ghost"
            size="icon-sm"
            className="-ml-2"
            onClick={cancel}
            aria-label={t("panel.backToInfo")}
            title={t("panel.backToInfo")}
          >
            <ArrowLeft />
          </Button>
        )}
        <h2 className="flex-1 font-semibold">{t("panel.label")}</h2>
        {item.qualification && (
          <Badge variant="secondary" className="gap-1">
            <CircleCheck className="size-3.5" /> {t("qualification.form.qualified")}
          </Badge>
        )}
      </div>

      <form
        id={formId}
        data-form={formId}
        noValidate
        onSubmit={onSubmit}
        className="min-h-0 flex-1 overflow-y-auto px-5 py-5"
      >
        {!editable && !item.qualification ? (
          <p className="text-muted-foreground text-sm">{t("qualification.form.notQualified")}</p>
        ) : (
          <fieldset disabled={!editable || saving} className="grid gap-5">
            <TypeField draft={draft} set={set} error={shown.type} />

            {!form && <p className="text-muted-foreground text-sm">{t("qualification.form.chooseTypeHint")}</p>}

            {form === "facture" && <InvoiceFolderField item={item} draft={draft} set={set} error={shown.folderId} />}

            {form === "ticket" && (
              <Field label={t("qualification.form.ticket")} required error={shown.category}>
                <Choices
                  label={t("qualification.form.ticketCategory")}
                  options={TICKET_CATEGORIES}
                  labels={{
                    deplacement: labels.ticketCategory("deplacement"),
                    carburant: labels.ticketCategory("carburant"),
                    restaurant: labels.ticketCategory("restaurant"),
                    supermarche: labels.ticketCategory("supermarche"),
                    divers: labels.ticketCategory("divers"),
                  }}
                  value={draft.category}
                  onChange={(v: TicketCategory | "") => set("category", v)}
                  invalid={Boolean(shown.category)}
                />
              </Field>
            )}

            {form && (
              <>
                <Field
                  id={`${formId}-name`}
                  label={t(form === "generique" ? "qualification.form.fileName" : "qualification.form.documentName")}
                  required
                  error={shown.baseName}
                >
                  <InputGroup>
                    <InputGroupInput
                      id={`${formId}-name`}
                      value={draft.baseName}
                      onChange={(e) => set("baseName", e.target.value)}
                      aria-invalid={Boolean(shown.baseName)}
                    />
                    <InputGroupAddon align="inline-end">
                      {draft.baseName && (
                        <InputGroupButton
                          size="icon-xs"
                          aria-label={t("qualification.form.clearName")}
                          onClick={() => set("baseName", "")}
                        >
                          <X />
                        </InputGroupButton>
                      )}
                      {ext && <InputGroupText>{ext}</InputGroupText>}
                    </InputGroupAddon>
                  </InputGroup>
                </Field>

                <div className={cn("grid gap-5", { "sm:grid-cols-2 sm:gap-4": form !== "generique" })}>
                  <DateField
                    id={`${formId}-date`}
                    label={t("fields.date")}
                    required
                    draft={draft}
                    set={set}
                    field="date"
                    error={shown.date}
                  />
                  {form === "facture" && (
                    <DateField
                      id={`${formId}-due`}
                      label={t("fields.dueDate")}
                      draft={draft}
                      set={set}
                      field="dueDate"
                      error={shown.dueDate}
                    />
                  )}
                  {form === "ticket" && (
                    <AmountField
                      id={`${formId}-amount`}
                      label={t("fields.amount")}
                      required
                      draft={draft}
                      set={set}
                      field="amount"
                      error={shown.amount}
                    />
                  )}
                </div>
              </>
            )}

            {form === "facture" && (
              <>
                <div className="grid gap-5 sm:grid-cols-2 sm:gap-4">
                  <AmountField
                    id={`${formId}-amount`}
                    label={t("fields.amount")}
                    required
                    draft={draft}
                    set={set}
                    field="amount"
                    suggestion={suggestionFor("amount")}
                    error={shown.amount}
                  />
                  <Field id={`${formId}-kind`} label={t("fields.invoiceKind")} required error={shown.invoiceKind}>
                    <Select
                      items={INVOICE_KINDS.map((kind) => ({ value: kind, label: labels.invoiceKind(kind) }))}
                      value={draft.invoiceKind || null}
                      onValueChange={(v) => set("invoiceKind", (v ?? "") as InvoiceKind | "")}
                    >
                      <SelectTrigger id={`${formId}-kind`} className="w-full" aria-invalid={Boolean(shown.invoiceKind)}>
                        <SelectValue placeholder={t("qualification.form.select")} />
                      </SelectTrigger>
                      <SelectContent>
                        {INVOICE_KINDS.map((k) => (
                          <SelectItem key={k} value={k}>
                            {labels.invoiceKind(k)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                </div>
                <Section title={t("qualification.form.more")}>
                  <div className="grid gap-5 sm:grid-cols-2 sm:gap-4">
                    <TextField
                      id={`${formId}-number`}
                      label={t("fields.number")}
                      draft={draft}
                      set={set}
                      field="invoiceNumber"
                    />
                    <DateField
                      id={`${formId}-paid`}
                      label={t("fields.paymentDate")}
                      draft={draft}
                      set={set}
                      field="paymentDate"
                      error={shown.paymentDate}
                    />
                    <AmountField
                      id={`${formId}-vat`}
                      label={t("fields.vatAmount")}
                      draft={draft}
                      set={set}
                      field="vatAmount"
                      suggestion={suggestionFor("vatAmount")}
                      error={shown.vatAmount}
                    />
                    <AmountField
                      id={`${formId}-net`}
                      label={t("fields.netAmount")}
                      draft={draft}
                      set={set}
                      field="netAmount"
                      suggestion={suggestionFor("netAmount")}
                      error={shown.netAmount}
                    />
                    <TextField
                      id={`${formId}-ref`}
                      label={t("fields.reference")}
                      draft={draft}
                      set={set}
                      field="reference"
                    />
                    <DateField
                      id={`${formId}-processed`}
                      label={t("fields.processingDate")}
                      draft={draft}
                      set={set}
                      field="processingDate"
                      error={shown.processingDate}
                    />
                  </div>
                </Section>
              </>
            )}

            {form === "ticket" && (
              <Section title={t("qualification.form.more")}>
                <Field label={t("fields.payment")}>
                  <Choices
                    label={t("qualification.form.paymentMeans")}
                    options={PAYMENT_METHODS}
                    labels={{
                      pro: labels.paymentMethod("pro"),
                      perso: labels.paymentMethod("perso"),
                    }}
                    value={draft.payment}
                    onChange={(v: PaymentMethod | "") => set("payment", v)}
                  />
                </Field>
              </Section>
            )}

            {form && (
              <Field id={`${formId}-comment`} label={t("fields.comment")} error={shown.comment}>
                <Textarea
                  id={`${formId}-comment`}
                  value={draft.comment}
                  maxLength={COMMENT_MAX}
                  rows={3}
                  onChange={(e) => set("comment", e.target.value)}
                  aria-invalid={Boolean(shown.comment)}
                  className="min-h-20"
                />
                <p className="text-muted-foreground text-right text-xs tabular-nums">
                  {draft.comment.length}/{COMMENT_MAX}
                </p>
              </Field>
            )}
          </fieldset>
        )}
      </form>

      {editable && (
        <div className="flex justify-end gap-2 border-t px-5 py-3">
          <Button variant="outline" disabled={(!dirty && !onBack) || saving} onClick={cancel}>
            {t("common:actions.cancel")}
          </Button>
          <Button type="submit" form={formId} disabled={saving || (!dirty && Boolean(item.qualification))}>
            {saving ? t("qualification.form.saving") : t("common:actions.save")}
          </Button>
        </div>
      )}
    </aside>
  );
}
