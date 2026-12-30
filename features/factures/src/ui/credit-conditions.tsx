"use client";

import { FileText, MessageSquareText } from "lucide-react";
import { useState } from "react";

import type {} from "@casier/facturier/i18n/messages";
import { CountedTextarea, FieldError } from "@casier/facturier/ui/condition-blocks";
import { ChoiceChips, ConditionBlock } from "@casier/facturier/ui/condition-fields";
import { GHOST_FIELD, Property } from "@casier/facturier/ui/editor-parts";
import { Button } from "@casier/ui/components/button";
import { Popover, PopoverContent, PopoverTrigger } from "@casier/ui/components/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@casier/ui/components/select";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { CREDIT_REASONS, type CreditConditions, REASON_DETAIL_MAX, SETTLEMENTS } from "../domain/credit-conditions";
import type { Invoice } from "../domain/invoice";
import type {} from "../i18n/messages";
import { InvoicePickerList } from "./origin-invoice-picker";

type Props = {
  value: CreditConditions;
  onChange: (value: CreditConditions) => void;
  issues: ReadonlySet<string>;
  readOnly?: boolean;
};

/**
 * Propriétés d'en-tête propres à l'avoir : facture d'origine (recherche sur place) et motif. Elles précèdent celles de
 * la facture (échéance, paiement, déjà remboursé), que l'avoir reprend.
 */
export function CreditProperties({
  value,
  onChange,
  issues,
  readOnly,
  onPickOrigin,
}: Props & { onPickOrigin: (invoice: Invoice) => void }) {
  const { t } = useTranslation(["factures", "facturier", "common"]);
  const [open, setOpen] = useState(false);
  const reasonItems = CREDIT_REASONS.map((r) => ({ value: r, label: t(`reasons.${r}`) }));

  return (
    <>
      <Property icon={FileText} label={t("properties.origin")}>
        <div className="flex flex-wrap items-center gap-2">
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger
              disabled={readOnly}
              render={
                <Button
                  variant="ghost"
                  size="sm"
                  aria-invalid={issues.has("origin") || undefined}
                  className={cn(
                    "font-medium",
                    !value.originNumber && "text-muted-foreground",
                    issues.has("origin") && "text-destructive",
                  )}
                />
              }
            >
              {value.originNumber || t("properties.originPick")}
            </PopoverTrigger>
            <PopoverContent align="start" className="w-[min(28rem,calc(100vw-2rem))] gap-0 p-0">
              <InvoicePickerList
                autoFocus
                selectedId={value.originInvoiceId}
                onPick={(invoice) => {
                  setOpen(false);
                  onPickOrigin(invoice);
                }}
              />
            </PopoverContent>
          </Popover>
          {issues.has("origin") && <span className="text-destructive text-xs">{t("errors.origin")}</span>}
        </div>
      </Property>
      <Property icon={MessageSquareText} label={t("properties.reason")}>
        <Select
          items={reasonItems}
          value={value.reason}
          disabled={readOnly}
          onValueChange={(v) => v && onChange({ ...value, reason: v as CreditConditions["reason"] })}
        >
          <SelectTrigger size="sm" aria-label={t("properties.reason")} className={cn(GHOST_FIELD, "w-fit")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {reasonItems.map((i) => (
              <SelectItem key={i.value} value={i.value}>
                {i.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Property>
    </>
  );
}

/**
 * Blocs propres à l'avoir, ajoutés à ceux de la facture avant « Mention particulière » : règlement (remboursement ou
 * déduction sur une prochaine facture) et précision du motif.
 */
export function CreditBlocks({ value, onChange, issues, readOnly }: Props) {
  const { t } = useTranslation(["factures", "facturier", "common"]);
  /** La précision est obligatoire pour « Autre motif » (motif choisi en tête). */
  const detailIssues = (d: { reasonDetail: string }) =>
    value.reason === "autre" && !d.reasonDetail.trim() ? ["reasonDetail"] : [];

  return (
    <>
      <ConditionBlock
        title={t("properties.settlement")}
        summary={t(`settlements.${value.settlement}`)}
        value={{ settlement: value.settlement }}
        onCommit={(v) => onChange({ ...value, ...v })}
        readOnly={readOnly}
      >
        {(draft, set) => (
          <ChoiceChips
            options={SETTLEMENTS.map((s) => ({ value: s, label: t(`settlements.${s}`) }))}
            selected={[draft.settlement]}
            disabled={readOnly}
            onToggle={(settlement) => set({ settlement })}
          />
        )}
      </ConditionBlock>
      <ConditionBlock
        title={t("conditions.reasonDetail")}
        summary={issues.has("reasonDetail") ? t("errors.reasonDetail") : value.reasonDetail || t("conditions.none")}
        invalid={issues.has("reasonDetail")}
        value={{ reasonDetail: value.reasonDetail }}
        onCommit={(v) => onChange({ ...value, ...v })}
        issuesOf={detailIssues}
        readOnly={readOnly}
      >
        {(draft, set, problems) => (
          <label className="grid gap-1.5">
            <span className="text-muted-foreground text-xs">
              {t("conditions.reasonDetail")}
              {value.reason === "autre" && <span className="text-destructive"> *</span>}
            </span>
            <CountedTextarea
              value={draft.reasonDetail}
              onChange={(reasonDetail) => set({ reasonDetail })}
              max={REASON_DETAIL_MAX}
              readOnly={readOnly}
              placeholder={t("conditions.reasonDetailPlaceholder")}
              aria-invalid={problems.has("reasonDetail") || undefined}
            />
            <FieldError show={problems.has("reasonDetail")}>{t("errors.reasonDetail")}</FieldError>
          </label>
        )}
      </ConditionBlock>
    </>
  );
}

/** Conditions de l'avoir dans l'aperçu A4. */
export function CreditConditionsPreview({ value }: { value: CreditConditions }) {
  const { t } = useTranslation(["factures", "facturier"]);
  const settlement = t(`settlements.${value.settlement}`);
  return (
    <div className="grid gap-0.5 text-neutral-700">
      {value.originNumber && (
        <p className="font-medium text-neutral-900">{t("preview.creditOf", { number: value.originNumber })}</p>
      )}
      <p>
        {t("preview.reason", { value: [t(`reasons.${value.reason}`), value.reasonDetail].filter(Boolean).join(" — ") })}
      </p>
      <p>{t("preview.settlement", { value: settlement })}</p>
    </div>
  );
}
