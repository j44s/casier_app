"use client";

import { Wallet } from "lucide-react";
import type * as React from "react";

import { formatDay } from "@casier/core/dates";
import { Checkbox } from "@casier/ui/components/checkbox";
import { Input } from "@casier/ui/components/input";
import { Switch } from "@casier/ui/components/switch";
import { Textarea } from "@casier/ui/components/textarea";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import {
  bankDetailsMissing,
  type Customer,
  type DeliveryAddress,
  type Emitter,
  hasBankDetails,
  deliveryAddressIssues,
  type Line,
  operationCategory,
  type PaymentMethod,
} from "../domain/sales-document";
import type {} from "../i18n/messages";
import {
  ConditionBlock,
  DeliveryAddressFields,
  OperationSummary,
  PaymentMethodChips,
  useDeliveryAddressText,
} from "./condition-fields";
import { Collapse, Property } from "./editor-parts";
import { openEmitter } from "./emitter-block";

/*
 * Briques communes aux devis, factures et avoirs, pour qu'ils se ressemblent : même propriété « Paiement » en tête,
 * mêmes blocs-formulaires « Livraison » et « Mention particulière » dans la section Conditions. Chaque module garde
 * ses blocs propres (échéancier, pénalités, motif…) et les place entre eux avec `ConditionBlock`.
 */

/** Erreur sous un champ. */
export const FieldError = ({ show, children }: { show: boolean; children: React.ReactNode }) =>
  show ? <span className="text-destructive text-xs">{children}</span> : null;

/** Liste des blocs de la section Conditions (alignés sur le texte du document, comme des « toggles » Notion). */
export function ConditionBlocks({ children }: { children: React.ReactNode }) {
  return <div className="-mx-2 grid grid-cols-[minmax(0,1fr)] gap-2">{children}</div>;
}

/** Zone de texte avec compteur de caractères. */
export function CountedTextarea({
  value,
  onChange,
  max,
  className,
  ...props
}: Omit<React.ComponentProps<typeof Textarea>, "value" | "onChange" | "maxLength"> & {
  value: string;
  onChange: (value: string) => void;
  max: number;
}) {
  const { t } = useTranslation(["facturier"]);
  return (
    <span className="grid gap-1.5">
      <Textarea
        value={value}
        maxLength={max}
        onChange={(e) => onChange(e.target.value)}
        className={cn("min-h-14 resize-none", className)}
        {...props}
      />
      <span className="text-muted-foreground justify-self-end text-xs tabular-nums">
        {t("conditionFields.characters", { count: value.length, max })}
      </span>
    </span>
  );
}

/** Propriété d'en-tête « Paiement » : un moyen, en puces. */
export function PaymentProperty({
  value,
  onChange,
  invalid,
  emitter,
  readOnly,
}: {
  value: PaymentMethod | null;
  onChange: (value: PaymentMethod) => void;
  invalid: boolean;
  /** Émetteur du document : sans IBAN ni BIC, le virement n'est pas proposé. */
  emitter: Emitter;
  readOnly?: boolean;
}) {
  const { t } = useTranslation(["facturier"]);
  const noBank = !hasBankDetails(emitter);
  // Virement déjà choisi alors que l'IBAN ou le BIC manque (copie ancienne, émetteur modifié) : une erreur.
  const blocked = bankDetailsMissing(value, emitter);
  return (
    <Property icon={Wallet} label={t("blocks.payment")}>
      <div className="grid gap-1 py-1">
        <PaymentMethodChips
          size="sm"
          value={value}
          onChange={onChange}
          invalid={invalid || blocked}
          disabled={readOnly}
          noBankDetails={noBank}
        />
        <FieldError show={invalid}>{t("blocks.paymentRequired")}</FieldError>
        {noBank && (
          <p
            className={cn("flex flex-wrap items-center gap-x-2 text-xs", {
              "text-destructive": blocked,
              "text-muted-foreground": !blocked,
            })}
          >
            {t(blocked ? "conditionFields.bankDetails" : "conditionFields.transferUnavailable")}
            {!readOnly && (
              <button
                type="button"
                onClick={openEmitter}
                className="text-foreground font-medium underline-offset-2 hover:underline"
              >
                {t("conditionFields.completeEmitter")}
              </button>
            )}
          </p>
        )}
      </div>
    </Property>
  );
}

/** Part des conditions éditée par le bloc « Livraison ». */
type Delivery = {
  /** Date (AAAA-MM-JJ) ou délai en texte libre, selon `timing`. */
  timing: string;
  otherAddress: boolean;
  address: DeliveryAddress;
};

const DELIVERY_DELAY_MAX = 120;

/** Problèmes du bloc « Livraison » : adresse différente cochée mais incomplète. */
const deliveryIssues = (d: Delivery) =>
  d.otherAddress && deliveryAddressIssues(d.address).length > 0 ? ["address"] : [];

/**
 * Bloc « Livraison » (formulaire) : catégorie de l'opération (déduite des lignes, lecture seule), date (`timing`
 * « date », facture et avoir) ou délai en texte (« delay », devis), adresse de livraison différente (obligatoire une
 * fois cochée).
 */
export function DeliveryBlock({
  value,
  onCommit,
  timing,
  lines,
  customer,
  invalid,
  readOnly,
}: {
  value: Delivery;
  onCommit: (value: Delivery) => void;
  timing: "date" | "delay";
  lines: readonly Line[];
  customer: Customer | null;
  invalid: boolean;
  readOnly?: boolean;
}) {
  const { t } = useTranslation(["facturier"]);
  const locale = useLocale();
  const addressText = useDeliveryAddressText();
  const operation = operationCategory(lines);
  const when = value.timing
    ? timing === "date"
      ? formatDay(value.timing, locale)
      : value.timing
    : t(timing === "date" ? "blocks.noDate" : "blocks.noDelay");
  const summary = [
    operation && t(`operations.${operation}`),
    when,
    value.otherAddress ? addressText(value.address) || t("blocks.otherAddressShort") : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <ConditionBlock
      title={t("blocks.delivery")}
      summary={invalid ? t("blocks.addressRequired") : summary}
      invalid={invalid}
      value={value}
      onCommit={onCommit}
      issuesOf={deliveryIssues}
      readOnly={readOnly}
    >
      {(draft, set, issues) => (
        <>
          <OperationSummary lines={lines} />
          {timing === "date" ? (
            <label className="grid w-fit gap-1.5">
              <span className="text-muted-foreground text-xs">{t("blocks.deliveryDate")}</span>
              <Input
                type="date"
                value={draft.timing}
                readOnly={readOnly}
                onChange={(e) => set({ timing: e.target.value })}
                className="h-9 w-fit"
              />
            </label>
          ) : (
            <label className="grid gap-1.5">
              <span className="text-muted-foreground text-xs">{t("blocks.deliveryDelay")}</span>
              <CountedTextarea
                value={draft.timing}
                onChange={(v) => set({ timing: v })}
                max={DELIVERY_DELAY_MAX}
                readOnly={readOnly}
                placeholder={t("blocks.deliveryDelayPlaceholder")}
              />
            </label>
          )}
          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={draft.otherAddress}
              disabled={readOnly}
              onCheckedChange={(v) => set({ otherAddress: v === true })}
            />
            {t("blocks.otherAddress")}
          </label>
          <Collapse open={draft.otherAddress}>
            <div className="pt-1">
              <DeliveryAddressFields
                value={draft.address}
                onChange={(address) => set({ address })}
                customer={customer}
                showErrors={issues.has("address")}
                readOnly={readOnly}
              />
            </div>
          </Collapse>
        </>
      )}
    </ConditionBlock>
  );
}

/** Part des conditions éditée par le bloc « Mention particulière » ; `rcp` absent : option non proposée (devis). */
type Mention = { mention: string; rcp?: boolean };

/** Bloc « Mention particulière » (formulaire facultatif, dernier bloc de tous les documents). */
export function MentionBlock({
  value,
  onCommit,
  max,
  placeholder,
  readOnly,
}: {
  value: Mention;
  onCommit: (value: Mention) => void;
  max: number;
  placeholder?: string;
  readOnly?: boolean;
}) {
  const { t } = useTranslation(["facturier"]);
  return (
    <ConditionBlock
      title={t("blocks.mention")}
      summary={[value.rcp ? "RCP" : null, value.mention].filter(Boolean).join(" · ") || t("blocks.none")}
      value={value}
      onCommit={onCommit}
      readOnly={readOnly}
    >
      {(draft, set) => (
        <>
          {draft.rcp !== undefined && (
            <label className="flex items-start justify-between gap-4 text-sm">
              <span className="grid gap-0.5">
                <span className="font-medium">{t("blocks.rcp")}</span>
                <span className="text-muted-foreground text-xs">{t("blocks.rcpHint")}</span>
              </span>
              <Switch checked={draft.rcp} disabled={readOnly} onCheckedChange={(rcp) => set({ rcp })} />
            </label>
          )}
          <CountedTextarea
            value={draft.mention}
            onChange={(mention) => set({ mention })}
            max={max}
            readOnly={readOnly}
            placeholder={placeholder}
            aria-label={t("blocks.mention")}
            className="min-h-16"
          />
        </>
      )}
    </ConditionBlock>
  );
}
