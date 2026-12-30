"use client";

import { Check, ChevronRight, Copy } from "lucide-react";
import type * as React from "react";
import { useId, useState } from "react";

import { Button } from "@casier/ui/components/button";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { Input } from "@casier/ui/components/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@casier/ui/components/select";

import {
  COUNTRIES,
  type Customer,
  type DeliveryAddress,
  deliveryAddressIssues,
  deliveryAddressOf,
  type Line,
  operationCategory,
  PAYMENT_METHODS,
  type PaymentMethod,
} from "../domain/sales-document";
import type {} from "../i18n/messages";
import { Collapse } from "./editor-parts";

/*
 * Champs que les formulaires de conditions (propres à chaque document, dans leurs modules) peuvent assembler : puces de
 * choix, moyen de paiement, catégorie de l'opération (déduite des lignes), adresse de livraison, bloc replié. Le
 * formulaire lui-même reste dans le module ; les blocs communs aux documents sont dans `condition-blocks.tsx`.
 */

/** Puces à cocher (plusieurs choix) ou à choisir (un seul) : plus rapide qu'une liste déroulante. */
export function ChoiceChips<T extends string>({
  options,
  selected,
  onToggle,
  invalid,
  disabled,
  size = "default",
}: {
  /** `disabled` : option indisponible (grisée), `title` : pourquoi. */
  options: readonly { value: T; label: string; disabled?: boolean; title?: string }[];
  selected: readonly T[];
  onToggle: (value: T) => void;
  invalid?: boolean;
  disabled?: boolean;
  /** `sm` : puces compactes (propriétés d'en-tête). */
  size?: "default" | "sm";
}) {
  return (
    <div className={cn("flex flex-wrap", { "gap-1.5": size === "sm", "gap-2": size !== "sm" })}>
      {options.map((o) => {
        const on = selected.includes(o.value);
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            disabled={disabled || (o.disabled && !on)}
            title={o.title}
            onClick={() => onToggle(o.value)}
            className={cn(
              "flex items-center gap-1.5 rounded-full border transition-all duration-200 disabled:opacity-60",
              { "h-7 px-2.5 text-xs": size === "sm", "h-8 px-3 text-sm": size !== "sm" },
              {
                "border-primary bg-primary text-primary-foreground": on,
                "hover:bg-muted/60 bg-background text-foreground": !on,
              },
              invalid && !on && !o.disabled && "border-amber-500/60",
              o.disabled && on && "border-destructive bg-destructive/10 text-destructive",
            )}
          >
            <Check
              className={cn("size-3.5 transition-all", { "w-3.5 opacity-100": on, "-ml-1.5 w-0 opacity-0": !on })}
            />
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Puces du moyen de paiement (un seul ; sans titre : pour une propriété d'en-tête ou un groupe). */
export function PaymentMethodChips({
  value,
  onChange,
  invalid,
  disabled,
  noBankDetails,
  size,
}: {
  value: PaymentMethod | null;
  onChange: (value: PaymentMethod) => void;
  invalid?: boolean;
  disabled?: boolean;
  /** Émetteur sans IBAN ni BIC : virement indisponible. */
  noBankDetails?: boolean;
  size?: "default" | "sm";
}) {
  const { t } = useTranslation(["facturier"]);
  return (
    <ChoiceChips
      options={PAYMENT_METHODS.map((m) => ({
        value: m,
        label: t(`paymentMethods.${m}`),
        ...(m === "virement" && noBankDetails && { disabled: true, title: t("conditionFields.transferUnavailable") }),
      }))}
      selected={value ? [value] : []}
      invalid={invalid}
      disabled={disabled}
      size={size}
      onToggle={onChange}
    />
  );
}

/**
 * Catégorie de l'opération, en lecture seule : elle se déduit de la nature des lignes (biens, services ou les deux).
 */
export function OperationSummary({ lines }: { lines: readonly Pick<Line, "kind">[] }) {
  const { t } = useTranslation(["facturier"]);
  const operation = operationCategory(lines);
  return (
    <div className="grid gap-0.5 text-sm">
      <span className="text-muted-foreground text-xs">{t("conditionFields.operation")}</span>
      <span className="font-medium">{operation ? t(`operations.${operation}`) : "—"}</span>
      <span className="text-muted-foreground text-xs">{t("conditionFields.operationHint")}</span>
    </div>
  );
}

/** Pays par code, dans la langue de l'interface. */
const countryName = (locale: string, code: string) =>
  new Intl.DisplayNames([locale], { type: "region" }).of(code) ?? code;
const flag = (code: string) => String.fromCodePoint(...[...code].map((c) => 0x1f1a5 + c.charCodeAt(0)));

/** Adresse de livraison différente : établissement, adresse, code postal, ville, pays ; « Reprendre l'adresse du client ». */
export function DeliveryAddressFields({
  value,
  onChange,
  customer,
  showErrors,
  readOnly,
}: {
  value: DeliveryAddress;
  onChange: (value: DeliveryAddress) => void;
  customer: Customer | null;
  showErrors: boolean;
  readOnly?: boolean;
}) {
  const { t } = useTranslation(["facturier"]);
  const locale = useLocale();
  const issues = showErrors ? new Set<string>(deliveryAddressIssues(value)) : new Set<string>();
  const set = (change: Partial<DeliveryAddress>) => onChange({ ...value, ...change });
  const field = (key: "name" | "address" | "postalCode" | "city", className?: string) => (
    <label className={cn("grid gap-1", className)}>
      <span className="text-muted-foreground text-xs">
        {t(`deliveryAddress.${key}`)}
        <span className="text-destructive"> *</span>
      </span>
      <Input
        value={value[key]}
        readOnly={readOnly}
        onChange={(e) => set({ [key]: e.target.value })}
        aria-invalid={issues.has(key) || undefined}
        inputMode={key === "postalCode" ? "numeric" : undefined}
        autoComplete={
          { name: "organization", address: "street-address", postalCode: "postal-code", city: "address-level2" }[key]
        }
      />
      {issues.has(key) && (
        <span className="text-destructive text-xs">
          {key === "postalCode" && value.postalCode.trim()
            ? t("deliveryAddress.postalCodeInvalid")
            : t("deliveryAddress.required")}
        </span>
      )}
    </label>
  );
  const countryItems = COUNTRIES.map((c) => ({ value: c, label: `${flag(c)}  ${countryName(locale, c)}` }));

  return (
    <div className="grid gap-3 sm:grid-cols-[8rem_minmax(0,1fr)_minmax(0,1fr)]">
      {field("name", "sm:col-span-3")}
      {field("address", "sm:col-span-3")}
      {field("postalCode")}
      {field("city")}
      <label className="grid content-start gap-1">
        <span className="text-muted-foreground text-xs">{t("deliveryAddress.country")}</span>
        <Select
          items={countryItems}
          value={value.country}
          disabled={readOnly}
          onValueChange={(v) => v && set({ country: v as DeliveryAddress["country"] })}
        >
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {countryItems.map((c) => (
              <SelectItem key={c.value} value={c.value}>
                {c.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </label>
      {customer && !readOnly && (
        <Button
          variant="ghost"
          size="xs"
          className="text-muted-foreground w-fit sm:col-span-3"
          onClick={() => onChange(deliveryAddressOf(customer))}
        >
          <Copy /> {t("deliveryAddress.fromCustomer")}
        </Button>
      )}
    </div>
  );
}

/** Adresse de livraison sur une ligne (résumé, aperçu). */
export function useDeliveryAddressText() {
  const locale = useLocale();
  return (a: DeliveryAddress) =>
    [
      a.name,
      a.address,
      [a.postalCode, a.city].filter(Boolean).join(" "),
      a.country === "FR" ? "" : countryName(locale, a.country),
    ]
      .filter((x) => x.trim())
      .join(", ");
}

/**
 * Bloc de conditions replié (comme un « toggle » Notion), qui s'ouvre en **formulaire** : titre et résumé d'une ligne ;
 * ouvert, il édite une copie (`draft`) de sa part des conditions (`value`), puis « Valider » l'enregistre si elle est
 * complète (`issuesOf` vide ; sinon les erreurs s'affichent sous les champs) et « Annuler » l'abandonne. Un bloc qui
 * devient invalide de l'extérieur (`invalid` : motif changé en tête…) s'ouvre seul, erreurs affichées.
 */
export function ConditionBlock<T>({
  title,
  summary,
  invalid,
  value,
  onCommit,
  issuesOf,
  readOnly,
  children,
}: {
  title: string;
  summary: React.ReactNode;
  invalid?: boolean;
  value: T;
  onCommit: (value: T) => void;
  /** Problèmes du formulaire (identifiants) ; vide : il peut être validé. */
  issuesOf?: (draft: T) => readonly string[];
  readOnly?: boolean;
  /** Champs du formulaire : copie en cours, modification partielle, problèmes à afficher. */
  children: (draft: T, set: (change: Partial<T>) => void, issues: ReadonlySet<string>) => React.ReactNode;
}) {
  const { t } = useTranslation(["facturier", "common"]);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);
  const [tried, setTried] = useState(false);
  const [wasInvalid, setWasInvalid] = useState(false);
  // Passage en erreur de l'extérieur : le bloc s'ouvre sur la valeur enregistrée (ajustement pendant le rendu).
  if (Boolean(invalid) !== wasInvalid) {
    setWasInvalid(Boolean(invalid));
    if (invalid && !open) {
      setDraft(value);
      setTried(true);
      setOpen(true);
    }
  }
  const id = useId();
  const problems = issuesOf?.(draft) ?? [];
  const shown = new Set(tried ? problems : []);

  const openForm = () => {
    setDraft(value);
    setTried(Boolean(invalid));
    setOpen(true);
  };
  const cancel = () => setOpen(false);
  const commit = () => {
    setTried(true);
    if (problems.length > 0) return;
    onCommit(draft);
    setOpen(false);
  };

  return (
    <div className={cn("rounded-lg transition-colors", open && "bg-muted/30 ring-border ring-1")}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => (open ? cancel() : openForm())}
        className="hover:bg-muted/50 flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm transition-colors"
      >
        <ChevronRight
          className={cn("text-muted-foreground size-4 shrink-0 transition-transform duration-200", open && "rotate-90")}
        />
        <span className="w-40 shrink-0 font-medium">{title}</span>
        <span
          className={cn("min-w-0 flex-1 truncate", {
            "text-amber-700 dark:text-amber-400": invalid,
            "text-muted-foreground": !invalid,
          })}
        >
          {summary}
        </span>
      </button>
      <Collapse open={open}>
        <form
          id={id}
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            commit();
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              cancel();
            }
          }}
          className="grid gap-3 px-2 pt-1 pb-3 sm:pl-8"
        >
          {open && children(draft, (change) => setDraft((d) => ({ ...d, ...change })), shown)}
          {!readOnly && (
            <div className="flex justify-end gap-2 pt-1">
              <Button type="button" variant="ghost" size="sm" onClick={cancel}>
                {t("common:actions.cancel")}
              </Button>
              <Button type="submit" size="sm">
                {t("blocks.validate")}
              </Button>
            </div>
          )}
        </form>
      </Collapse>
    </div>
  );
}
