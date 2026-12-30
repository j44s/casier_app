"use client";

import { Clock } from "lucide-react";

import { formatDay } from "@casier/core/dates";
import { type Customer, type Emitter, type Line, operationCategory } from "@casier/facturier/domain/sales-document";
import type {} from "@casier/facturier/i18n/messages";
import { ConditionBlocks, DeliveryBlock, MentionBlock, PaymentProperty } from "@casier/facturier/ui/condition-blocks";
import { useDeliveryAddressText } from "@casier/facturier/ui/condition-fields";
import { GHOST_FIELD, Property } from "@casier/facturier/ui/editor-parts";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@casier/ui/components/select";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { MENTION_MAX, type QuoteConditions, quoteValidUntil, VALIDITY_DAYS } from "../domain/quote-conditions";
import type {} from "../i18n/messages";

type Props = {
  value: QuoteConditions;
  onChange: (value: QuoteConditions) => void;
  /** Problèmes à signaler (vide avant une tentative de génération). */
  issues: ReadonlySet<string>;
  readOnly?: boolean;
};

/** Propriétés d'en-tête du devis, dans le même ordre que la facture : Validité (son « quand »), puis Paiement. */
export function QuoteProperties({
  value,
  onChange,
  issues,
  readOnly,
  issuedOn,
  emitter,
}: Props & { issuedOn: string; emitter: Emitter }) {
  const { t } = useTranslation(["devis", "facturier"]);
  const locale = useLocale();
  const validityItems = VALIDITY_DAYS.map((d) => ({ value: String(d), label: t("editor.validityDays", { count: d }) }));
  return (
    <>
      <Property icon={Clock} label={t("editor.validity")}>
        <div className="flex flex-wrap items-center gap-2">
          <Select
            items={validityItems}
            value={String(value.validityDays)}
            disabled={readOnly}
            onValueChange={(v) =>
              v && onChange({ ...value, validityDays: Number(v) as QuoteConditions["validityDays"] })
            }
          >
            <SelectTrigger size="sm" aria-label={t("editor.validity")} className={cn(GHOST_FIELD, "w-fit")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {validityItems.map((i) => (
                <SelectItem key={i.value} value={i.value}>
                  {i.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="text-muted-foreground text-sm">
            {t("editor.validUntil", { date: formatDay(quoteValidUntil(issuedOn, value), locale) })}
          </span>
        </div>
      </Property>
      <PaymentProperty
        value={value.paymentMethod}
        onChange={(paymentMethod) => onChange({ ...value, paymentMethod })}
        invalid={issues.has("paymentMethod")}
        emitter={emitter}
        readOnly={readOnly}
      />
    </>
  );
}

/**
 * Section « Conditions » du devis : blocs-formulaires Livraison (délai) et Mention particulière, comme la facture.
 * Chaque bloc s'enregistre par « Valider ».
 */
export function QuoteConditionsForm({
  value,
  onChange,
  issues,
  readOnly,
  lines,
  customer,
}: Props & { lines: readonly Line[]; customer: Customer | null }) {
  const { t } = useTranslation(["devis", "facturier"]);

  return (
    <ConditionBlocks>
      <DeliveryBlock
        timing="delay"
        value={{
          timing: value.deliveryDelay,
          otherAddress: value.otherDeliveryAddress,
          address: value.deliveryAddress,
        }}
        onCommit={(d) =>
          onChange({
            ...value,
            deliveryDelay: d.timing,
            otherDeliveryAddress: d.otherAddress,
            deliveryAddress: d.address,
          })
        }
        lines={lines}
        customer={customer}
        invalid={issues.has("deliveryAddress")}
        readOnly={readOnly}
      />
      <MentionBlock
        value={{ mention: value.mention }}
        onCommit={(m) => onChange({ ...value, mention: m.mention })}
        max={MENTION_MAX}
        placeholder={t("conditions.mentionPlaceholder")}
        readOnly={readOnly}
      />
    </ConditionBlocks>
  );
}

/** Conditions du devis dans l'aperçu A4. */
export function QuoteConditionsPreview({
  value,
  emitter,
  lines,
}: {
  value: QuoteConditions;
  emitter: Emitter;
  lines: readonly Line[];
}) {
  const { t } = useTranslation(["devis", "facturier"]);
  const addressText = useDeliveryAddressText();
  const operation = operationCategory(lines);
  const address = value.otherDeliveryAddress ? addressText(value.deliveryAddress) : "";
  return (
    <div className="grid gap-0.5 text-neutral-700">
      {operation && <p>{t("preview.operation", { value: t(`facturier:operations.${operation}`) })}</p>}
      {value.deliveryDelay && <p>{t("preview.delay", { value: value.deliveryDelay })}</p>}
      {address && <p>{t("preview.deliveryAddress", { value: address })}</p>}
      {value.paymentMethod && (
        <p>{t("preview.payment", { value: t(`facturier:paymentMethods.${value.paymentMethod}`) })}</p>
      )}
      {value.paymentMethod === "virement" && emitter.iban && (
        <p>{t("preview.bank", { iban: emitter.iban, bic: emitter.bic })}</p>
      )}
      {value.mention && <p className="mt-1 whitespace-pre-line">{value.mention}</p>}
    </div>
  );
}

/** Bas de l'aperçu : « Bon pour accord » et signature du client. */
export function QuoteAgreement() {
  const { t } = useTranslation(["devis"]);
  return (
    <div className="ml-auto grid w-1/2 gap-1">
      <p className="font-semibold text-neutral-950">{t("preview.agreement")}</p>
      <div className="h-20 rounded-md border border-dashed border-neutral-300" />
      <p className="text-[10px] text-neutral-500">{t("preview.agreementHint")}</p>
    </div>
  );
}
