"use client";

import { CalendarClock, HandCoins, RotateCcw } from "lucide-react";
import type * as React from "react";

import { centsToAmountInput, formatCents } from "@casier/core/amount";
import { formatDay } from "@casier/core/dates";
import { type Customer, type Emitter, type Line, operationCategory } from "@casier/facturier/domain/sales-document";
import type {} from "@casier/facturier/i18n/messages";
import {
  ConditionBlocks,
  CountedTextarea,
  DeliveryBlock,
  FieldError,
  MentionBlock,
  PaymentProperty,
} from "@casier/facturier/ui/condition-blocks";
import { ChoiceChips, ConditionBlock, useDeliveryAddressText } from "@casier/facturier/ui/condition-fields";
import { Collapse, GHOST_FIELD, Property } from "@casier/facturier/ui/editor-parts";
import { Button } from "@casier/ui/components/button";
import { Input } from "@casier/ui/components/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@casier/ui/components/select";
import { Switch } from "@casier/ui/components/switch";
import { AmountInput } from "@casier/ui/custom/amount-input";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import {
  DUE_DAYS_PRESETS,
  DUE_MODES,
  type InvoiceConditions,
  invoiceDueOn,
  MENTION_MAX,
  PENALTY_MAX,
  SCHEDULE_MAX,
} from "../domain/invoice-conditions";
import type {} from "../i18n/messages";

type Issues = ReadonlySet<string>;

type Props = {
  value: InvoiceConditions;
  onChange: (value: InvoiceConditions) => void;
  issues: Issues;
  readOnly?: boolean;
};

/**
 * Propriétés d'en-tête de la facture : ce qui change d'une facture à l'autre (échéance, moyen de paiement, acompte).
 */
export function InvoiceProperties({
  value,
  onChange,
  issues,
  readOnly,
  issuedOn,
  grossCents,
  paidLabel,
  emitter,
}: Props & {
  issuedOn: string;
  grossCents: number;
  /** Émetteur du document : sans IBAN ni BIC, le virement n'est pas proposé. */
  emitter: Emitter;
  /** Libellé de « Déjà payé » (« Déjà remboursé » pour un avoir). */
  paidLabel?: string;
}) {
  const { t } = useTranslation(["factures", "facturier", "common"]);
  const locale = useLocale();
  const set = <K extends keyof InvoiceConditions>(key: K, v: InvoiceConditions[K]) => onChange({ ...value, [key]: v });
  const dueOn = invoiceDueOn(issuedOn, value);
  const dueItems = DUE_MODES.map((m) => ({ value: m, label: t(`dueModes.${m}`) }));
  const paid = value.deposit !== "";
  const paidText = paidLabel ?? t("properties.paid");

  return (
    <>
      <Property icon={CalendarClock} label={t("properties.due")}>
        <div className="grid gap-1.5 py-1">
          <div className="flex flex-wrap items-center gap-2">
            <Select
              items={dueItems}
              value={value.dueMode}
              disabled={readOnly}
              onValueChange={(v) => v && set("dueMode", v as InvoiceConditions["dueMode"])}
            >
              <SelectTrigger size="sm" aria-label={t("properties.due")} className={cn(GHOST_FIELD, "w-fit")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="min-w-80">
                {dueItems.map((i) => (
                  <SelectItem key={i.value} value={i.value}>
                    <span className="grid">
                      <span>{i.label}</span>
                      <span className="text-muted-foreground text-xs">{t(`dueHints.${i.value}`)}</span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {value.dueMode === "jours" && (
              <span className="flex items-center gap-1.5">
                <Input
                  value={value.dueDays}
                  readOnly={readOnly}
                  inputMode="numeric"
                  onChange={(e) => set("dueDays", e.target.value)}
                  aria-label={t("properties.dueDays")}
                  aria-invalid={issues.has("dueDays") || undefined}
                  className="h-8 w-16 text-right tabular-nums"
                />
                <span className="text-muted-foreground text-sm">{t("properties.dueDays")}</span>
              </span>
            )}
            {value.dueMode === "date" && (
              <Input
                type="date"
                value={value.dueDate}
                readOnly={readOnly}
                min={issuedOn}
                onChange={(e) => set("dueDate", e.target.value)}
                aria-label={t("dueModes.date")}
                aria-invalid={issues.has("dueDate") || undefined}
                className="h-8 w-fit"
              />
            )}
            {value.dueMode !== "date" && (
              <span className="text-muted-foreground text-sm">
                {dueOn ? t("properties.dueOn", { date: formatDay(dueOn, locale) }) : t("properties.dueToComplete")}
              </span>
            )}
          </div>
          {value.dueMode === "jours" && (
            <ChoiceChips
              size="sm"
              options={DUE_DAYS_PRESETS.map((d) => ({
                value: String(d),
                label: t("properties.daysCount", { count: d }),
              }))}
              selected={[value.dueDays.trim()]}
              disabled={readOnly}
              onToggle={(d) => set("dueDays", d)}
            />
          )}
          <FieldError show={issues.has("dueDays")}>{t("errors.dueDays")}</FieldError>
          <FieldError show={issues.has("dueDate")}>{t("errors.dueDate")}</FieldError>
        </div>
      </Property>

      <PaymentProperty
        value={value.paymentMethod}
        onChange={(v) => set("paymentMethod", v)}
        invalid={issues.has("paymentMethod")}
        emitter={emitter}
        readOnly={readOnly}
      />

      <Property icon={HandCoins} label={paidText}>
        <div className="flex flex-wrap items-center gap-2">
          <Switch
            checked={paid}
            disabled={readOnly}
            aria-label={paidText}
            onCheckedChange={(on) => set("deposit", on ? centsToAmountInput(grossCents) : "")}
          />
          {paid && (
            <>
              <AmountInput
                value={value.deposit}
                readOnly={readOnly}
                onValueChange={(v) => set("deposit", v || "0,00")}
                aria-label={paidText}
                aria-invalid={issues.has("deposit") || undefined}
                groupClassName="h-8 w-36"
              />
              <span className="text-muted-foreground text-sm">
                {t("properties.paidOf", { gross: formatCents(grossCents, locale) })}
              </span>
            </>
          )}
          <FieldError show={issues.has("deposit")}>{t("errors.deposit")}</FieldError>
        </div>
      </Property>
    </>
  );
}

/**
 * Section « Conditions » de la facture : blocs-formulaires, dans l'ordre commun aux documents (Livraison, blocs propres
 * à la facture, Mention particulière en dernier). Chaque bloc s'enregistre par « Valider » ; l'échéancier est
 * obligatoire en plusieurs fois, les pénalités et la mention sont facultatives.
 */
export function InvoiceConditionsForm({
  value,
  onChange,
  issues,
  readOnly,
  lines,
  customer,
  extraBlocks,
}: Props & {
  lines: readonly Line[];
  customer: Customer | null;
  /** Blocs propres au document, placés avant « Mention particulière » (motif d'un avoir…). */
  extraBlocks?: React.ReactNode;
}) {
  const { t } = useTranslation(["factures", "facturier", "common"]);

  return (
    <ConditionBlocks>
      <DeliveryBlock
        timing="date"
        value={{
          timing: value.deliveryDate,
          otherAddress: value.otherDeliveryAddress,
          address: value.deliveryAddress,
        }}
        onCommit={(d) =>
          onChange({
            ...value,
            deliveryDate: d.timing,
            otherDeliveryAddress: d.otherAddress,
            deliveryAddress: d.address,
          })
        }
        lines={lines}
        customer={customer}
        invalid={issues.has("deliveryAddress")}
        readOnly={readOnly}
      />

      <ConditionBlock
        title={t("conditions.schedule")}
        summary={
          issues.has("schedule")
            ? t("errors.schedule")
            : value.installments
              ? value.schedule || t("conditions.several")
              : t("conditions.once")
        }
        invalid={issues.has("schedule")}
        value={{ installments: value.installments, schedule: value.schedule }}
        onCommit={(v) => onChange({ ...value, ...v })}
        issuesOf={(d) => (d.installments && !d.schedule.trim() ? ["schedule"] : [])}
        readOnly={readOnly}
      >
        {(draft, set, problems) => (
          <>
            <ChoiceChips
              options={[
                { value: "once", label: t("conditions.once") },
                { value: "several", label: t("conditions.several") },
              ]}
              selected={[draft.installments ? "several" : "once"]}
              disabled={readOnly}
              onToggle={(v) => set({ installments: v === "several" })}
            />
            <Collapse open={draft.installments}>
              <label className="grid gap-1.5 pt-1">
                <span className="text-muted-foreground text-xs">
                  {t("conditions.schedule")}
                  <span className="text-destructive"> *</span>
                </span>
                <CountedTextarea
                  value={draft.schedule}
                  onChange={(schedule) => set({ schedule })}
                  max={SCHEDULE_MAX}
                  readOnly={readOnly}
                  placeholder={t("conditions.schedulePlaceholder")}
                  aria-invalid={problems.has("schedule") || undefined}
                />
                <FieldError show={problems.has("schedule")}>{t("errors.schedule")}</FieldError>
              </label>
            </Collapse>
          </>
        )}
      </ConditionBlock>

      <ConditionBlock
        title={t("conditions.penalty")}
        summary={value.latePenalty || t("conditions.penaltyNone")}
        value={{ latePenalty: value.latePenalty }}
        onCommit={(v) => onChange({ ...value, ...v })}
        readOnly={readOnly}
      >
        {(draft, set) => (
          <>
            <CountedTextarea
              value={draft.latePenalty}
              onChange={(latePenalty) => set({ latePenalty })}
              max={PENALTY_MAX}
              readOnly={readOnly}
              aria-label={t("conditions.penalty")}
              className="min-h-20"
            />
            {!readOnly && (
              <Button
                variant="ghost"
                size="sm"
                className="w-fit"
                onClick={() => set({ latePenalty: t("defaults.latePenalty") })}
              >
                <RotateCcw /> {t("conditions.penaltyReset")}
              </Button>
            )}
          </>
        )}
      </ConditionBlock>

      {extraBlocks}

      <MentionBlock
        value={{ mention: value.mention, rcp: value.rcp }}
        onCommit={(m) => onChange({ ...value, mention: m.mention, rcp: Boolean(m.rcp) })}
        max={MENTION_MAX}
        readOnly={readOnly}
      />
    </ConditionBlocks>
  );
}

/** Conditions de la facture dans l'aperçu A4. */
export function InvoiceConditionsPreview({
  value,
  emitter,
  issuedOn,
  lines,
}: {
  value: InvoiceConditions;
  emitter: Emitter;
  issuedOn: string;
  lines: readonly Line[];
}) {
  const { t } = useTranslation(["factures", "facturier"]);
  const locale = useLocale();
  const addressText = useDeliveryAddressText();
  const dueOn = invoiceDueOn(issuedOn, value);
  const operation = operationCategory(lines);
  const address = value.otherDeliveryAddress ? addressText(value.deliveryAddress) : "";
  return (
    <div className="grid gap-0.5 text-neutral-700">
      {operation && <p>{t("preview.operation", { value: t(`facturier:operations.${operation}`) })}</p>}
      {value.deliveryDate && <p>{t("preview.deliveryDate", { value: formatDay(value.deliveryDate, locale) })}</p>}
      {address && <p>{t("preview.deliveryAddress", { value: address })}</p>}
      {value.paymentMethod && (
        <p>{t("preview.payment", { value: t(`facturier:paymentMethods.${value.paymentMethod}`) })}</p>
      )}
      {value.paymentMethod === "virement" && emitter.iban && (
        <p>{t("preview.bank", { iban: emitter.iban, bic: emitter.bic })}</p>
      )}
      {dueOn && (
        <p className="font-medium text-neutral-900">
          {t("preview.dueLine", { date: formatDay(dueOn, locale), mode: t(`dueModes.${value.dueMode}`) })}
        </p>
      )}
      {value.installments && value.schedule && <p>{t("preview.schedule", { value: value.schedule })}</p>}
      {value.latePenalty && <p className="mt-1 text-[10px] text-neutral-500">{value.latePenalty}</p>}
      {value.rcp && <p className="text-[10px] text-neutral-500">{t("conditions.rcpText")}</p>}
      {value.mention && <p className="mt-1 whitespace-pre-line">{value.mention}</p>}
    </div>
  );
}
