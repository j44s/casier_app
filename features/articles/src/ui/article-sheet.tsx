"use client";

import type * as React from "react";
import { useState } from "react";

import { amountInputToCents, formatCents } from "@casier/core/amount";
import { Textarea } from "@casier/ui/components/textarea";
import { AmountField, EditSheet, FormField, SelectField, TextField } from "@casier/ui/custom/edit-sheet";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";

import {
  ARTICLE_KINDS,
  type Article,
  type ArticleDraft,
  articleTotals,
  DETAIL_MAX,
  EMPTY_ARTICLE,
  toDraft,
  UNITS,
  validateArticle,
  VAT_RATES,
} from "../domain/article";
// Types des textes de ce paquet, pour les écrans qui l’affichent (ex. Ventes).
import type {} from "../i18n/messages";

import { cn } from "@casier/ui/lib/utils";

/**
 * Ajout (`article` absent) ou modification d'un article, avec le récapitulatif HT / TVA / TTC d'une unité.
 * Monté avec une `key` par ouverture. `others` : les autres articles (code unique).
 */
export function ArticleSheet({
  article,
  others,
  onClose,
  onSave,
}: {
  article?: Article;
  others: readonly Article[];
  onClose: () => void;
  onSave: (draft: ArticleDraft) => void;
}) {
  const { t } = useTranslation(["articles", "common"]);
  const locale = useLocale();
  const [draft, setDraft] = useState<ArticleDraft>(() => (article ? toDraft(article) : EMPTY_ARTICLE));
  const [submitted, setSubmitted] = useState(false);
  const errors = submitted ? validateArticle(draft, others) : {};
  const set = <K extends keyof ArticleDraft>(name: K, value: ArticleDraft[K]) =>
    setDraft((d) => ({ ...d, [name]: value }));
  const error = (name: keyof ArticleDraft) => errors[name] && t(`errors.${errors[name]}`);
  const totals = articleTotals(amountInputToCents(draft.unitPrice), draft.vatRate);

  return (
    <EditSheet
      open
      onClose={onClose}
      title={article ? t("sheet.editTitle") : t("sheet.createTitle")}
      submitLabel={article ? undefined : t("common:actions.add")}
      onSubmit={() => {
        setSubmitted(true);
        if (Object.keys(validateArticle(draft, others)).length) return false;
        onSave(draft);
      }}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label={t("fields.code")}
          required
          value={draft.code}
          onChange={(e) => set("code", e.target.value)}
          error={error("code")}
          className="[&_input]:uppercase"
        />
        <SelectField
          label={t("fields.kind")}
          required
          value={draft.kind}
          options={ARTICLE_KINDS.map((value) => ({ value, label: t(`kinds.${value}`) }))}
          onChange={(value) => set("kind", value)}
        />
      </div>
      <TextField
        label={t("fields.label")}
        required
        value={draft.label}
        onChange={(e) => set("label", e.target.value)}
        error={error("label")}
      />
      <FormField
        label={t("fields.detail")}
        error={error("detail")}
        hint={t("sheet.detailCount", { count: draft.detail.length, max: DETAIL_MAX })}
      >
        {(control) => (
          <Textarea
            {...control}
            rows={3}
            maxLength={DETAIL_MAX}
            value={draft.detail}
            onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => set("detail", e.target.value)}
          />
        )}
      </FormField>
      <div className="grid gap-5 sm:grid-cols-2">
        <AmountField
          label={t("fields.unitPrice")}
          required
          value={draft.unitPrice}
          onValueChange={(value) => set("unitPrice", value)}
          error={error("unitPrice")}
        />
        <SelectField
          label={t("fields.vatRate")}
          required
          value={draft.vatRate}
          options={VAT_RATES.map((value) => ({ value, label: t(`vatRates.${value}`) }))}
          onChange={(value) => set("vatRate", value)}
        />
        <SelectField
          label={t("fields.unit")}
          required
          value={draft.unit}
          options={UNITS.map((value) => ({ value, label: t(`units.${value}`) }))}
          onChange={(value) => set("unit", value)}
        />
        <SelectField
          label={t("fields.status")}
          required
          value={draft.active ? "active" : "inactive"}
          options={[
            { value: "active", label: t("status.active") },
            { value: "inactive", label: t("status.inactive") },
          ]}
          onChange={(value) => set("active", value === "active")}
          hint={draft.active ? t("status.activeHint") : t("status.inactiveHint")}
        />
      </div>

      <dl className="bg-muted/40 grid gap-2 rounded-lg border px-4 py-3 text-sm" aria-live="polite">
        <Total label={t("totals.net")} value={formatCents(totals.net, locale)} />
        <Total label={t("totals.vat")} value={formatCents(totals.vat, locale)} />
        <div className="border-t" />
        <Total label={t("totals.gross")} value={formatCents(totals.gross, locale)} strong />
      </dl>
    </EditSheet>
  );
}

function Total({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={cn({ "flex justify-between font-semibold": strong, "flex justify-between": !strong })}>
      <dt className={cn({ "text-muted-foreground": !strong })}>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}
