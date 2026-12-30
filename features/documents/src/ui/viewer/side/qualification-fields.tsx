"use client";

import { Sparkles, X } from "lucide-react";
import type * as React from "react";
import { useId } from "react";

import { parseAmount } from "@casier/core/amount";
import { Button } from "@casier/ui/components/button";
import { Input } from "@casier/ui/components/input";
import { Label } from "@casier/ui/components/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@casier/ui/components/select";
import { ToggleGroup, ToggleGroupItem } from "@casier/ui/components/toggle-group";
import { AmountInput } from "@casier/ui/custom/amount-input";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import {
  COMMENT_MAX,
  DOCUMENT_TYPE_GROUPS,
  DOCUMENT_TYPES,
  type DocumentType,
  type DraftError,
  type QualificationDraft,
} from "../../../domain/qualification";
import { useDocumentLabels } from "../../use-labels";
import { useFormatters } from "./use-formatters";

export type SetQualificationField = <K extends keyof QualificationDraft>(key: K, value: QualificationDraft[K]) => void;
type TextKey = "invoiceNumber" | "reference";
type DateKey = "date" | "dueDate" | "paymentDate" | "processingDate";
export type AmountKey = "amount" | "vatAmount" | "netAmount";

type FieldProps = {
  id?: string;
  label: string;
  required?: boolean;
  error?: DraftError;
  children: React.ReactNode;
};

export function Field({ id, label, required, error, children }: FieldProps) {
  const { t } = useTranslation("documents");
  const message = error
    ? (() => {
        switch (error) {
          case "required":
            return t("qualification.errors.required");
          case "badAmount":
            return t("qualification.errors.badAmount");
          case "badDate":
            return t("qualification.errors.badDate");
          case "chooseType":
            return t("qualification.errors.chooseType");
          case "badName":
            return t("qualification.errors.badName");
          case "commentTooLong":
            return t("qualification.errors.commentTooLong", { max: COMMENT_MAX });
          case "chooseCategory":
            return t("qualification.errors.chooseCategory");
          case "dueBeforeDate":
            return t("qualification.errors.dueBeforeDate");
          case "calcMismatch":
            return t("qualification.errors.calcMismatch");
          case "calcNetOverGross":
            return t("qualification.errors.calcNetOverGross");
          case "calcVatOverGross":
            return t("qualification.errors.calcVatOverGross");
        }
      })()
    : undefined;
  return (
    <div className="grid content-start gap-2">
      <Label htmlFor={id}>
        {label}
        {required && (
          <span aria-hidden className="text-destructive">
            *
          </span>
        )}
      </Label>
      {children}
      {message && <p className="text-destructive text-xs">{message}</p>}
    </div>
  );
}

type SectionProps = {
  title: string;
  children: React.ReactNode;
};

export function Section({ title, children }: SectionProps) {
  return (
    <section className="grid gap-4 border-t pt-5">
      <h3 className="text-sm font-semibold">{title}</h3>
      {children}
    </section>
  );
}

type TypeFieldProps = {
  draft: QualificationDraft;
  set: SetQualificationField;
  error?: DraftError;
};

export function TypeField({ draft, set, error }: TypeFieldProps) {
  const { t } = useTranslation("documents");
  const labels = useDocumentLabels();
  const id = useId();
  const typeItems = DOCUMENT_TYPES.map((type) => ({ value: type, label: labels.documentType(type) }));
  return (
    <Field id={id} label={t("fields.type")} required error={error}>
      <div className="flex gap-1.5">
        <Select
          items={typeItems}
          value={draft.type || null}
          onValueChange={(v) => set("type", (v ?? "") as DocumentType | "")}
        >
          <SelectTrigger id={id} className="min-w-0 flex-1" aria-invalid={Boolean(error)}>
            <SelectValue placeholder={t("qualification.form.selectType")}>
              {(v: DocumentType | null) =>
                v ? labels.documentType(v, draft.category) : t("qualification.form.selectType")
              }
            </SelectValue>
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false}>
            {DOCUMENT_TYPE_GROUPS.map((g) => (
              <SelectGroup key={g.id}>
                <SelectLabel>{labels.group(g.id)}</SelectLabel>
                {g.types.map((type) => (
                  <SelectItem key={type} value={type}>
                    {labels.documentType(type)}
                  </SelectItem>
                ))}
              </SelectGroup>
            ))}
          </SelectContent>
        </Select>
        {draft.type && (
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("qualification.form.clearType")}
            onClick={() => set("type", "")}
          >
            <X />
          </Button>
        )}
      </div>
    </Field>
  );
}

type ChoicesProps<T extends string> = {
  label: string;
  options: readonly T[];
  labels: Record<T, string>;
  value: T | "";
  onChange: (value: T | "") => void;
  invalid?: boolean;
};

/** Choix unique en boutons (catégorie de ticket, règlement) ; un second clic désélectionne. */
export function Choices<T extends string>({ label, options, labels, value, onChange, invalid }: ChoicesProps<T>) {
  return (
    <ToggleGroup
      aria-label={label}
      variant="outline"
      size="sm"
      value={value ? [value] : []}
      onValueChange={(v) => onChange(((v as T[])[0] ?? "") as T | "")}
      className="w-full flex-wrap"
    >
      {options.map((o) => (
        <ToggleGroupItem
          key={o}
          value={o}
          aria-invalid={invalid}
          className="aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary rounded-full px-3"
        >
          {labels[o]}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

type TextFieldProps = {
  id: string;
  label: string;
  draft: QualificationDraft;
  set: SetQualificationField;
  field: TextKey;
};

export function TextField({ id, label, draft, set, field }: TextFieldProps) {
  return (
    <Field id={id} label={label}>
      <Input id={id} value={draft[field]} onChange={(e) => set(field, e.target.value)} />
    </Field>
  );
}

type DateFieldProps = {
  id: string;
  label: string;
  required?: boolean;
  draft: QualificationDraft;
  set: SetQualificationField;
  field: DateKey;
  error?: DraftError;
};

export function DateField({ id, label, required, draft, set, field, error }: DateFieldProps) {
  return (
    <Field id={id} label={label} required={required} error={error}>
      <Input
        id={id}
        type="date"
        value={draft[field]}
        onChange={(e) => set(field, e.target.value)}
        aria-invalid={Boolean(error)}
      />
    </Field>
  );
}

type AmountFieldProps = {
  id: string;
  label: string;
  required?: boolean;
  draft: QualificationDraft;
  set: SetQualificationField;
  field: AmountKey;
  error?: DraftError;
  /** Montant déduit des deux autres (TTC = HT + TVA), proposé tant que le champ est vide. */
  suggestion?: string;
};

export function AmountField({ id, label, required, draft, set, field, error, suggestion }: AmountFieldProps) {
  const { t } = useTranslation("documents");
  const f = useFormatters();
  const hintId = `${id}-suggestion`;
  return (
    <Field id={id} label={label} required={required} error={error}>
      <AmountInput
        id={id}
        value={draft[field]}
        onValueChange={(value) => set(field, value)}
        suggestion={suggestion}
        aria-invalid={Boolean(error)}
        aria-describedby={suggestion ? hintId : undefined}
      />
      {suggestion && (
        <p
          id={hintId}
          className="text-muted-foreground animate-in fade-in-0 flex flex-wrap items-center gap-x-1.5 text-xs duration-300"
        >
          <Sparkles className="text-primary size-3.5" aria-hidden />
          {t("qualification.form.computed", { amount: f.amount(parseAmount(suggestion) ?? 0) })}
          <button
            type="button"
            onClick={() => set(field, suggestion)}
            className="text-primary font-medium underline-offset-4 hover:underline"
          >
            {t("qualification.form.use")}
          </button>
        </p>
      )}
    </Field>
  );
}
