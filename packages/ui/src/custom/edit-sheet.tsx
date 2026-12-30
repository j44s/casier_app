"use client";

import type * as React from "react";
import { useId } from "react";

import { Button } from "../components/button";
import { Input } from "../components/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/select";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "../components/sheet";
import { useTranslation } from "../hooks/use-i18n";
import { cn } from "../lib/utils";
import { AmountInput } from "./amount-input";

/*
 * Formulaire en panneau latéral (skill /formulaire-sheet) : fiche en lecture (`InfoGrid`, `InfoItem`), panneau de
 * modification (`EditSheet`) et champs avec libellé, aide et erreur (`FormField`, `TextField`, `AmountField`).
 */

/** Liste « libellé / valeur » en lecture. */
export function InfoGrid({ children, className }: { children: React.ReactNode; className?: string }) {
  return <dl className={cn("grid gap-x-6 gap-y-4 sm:grid-cols-2", className)}>{children}</dl>;
}

export function InfoItem({
  label,
  value,
  required,
  wide,
  action,
}: {
  label: string;
  value: React.ReactNode;
  /** Obligatoire et vide : signalé « À compléter ». */
  required?: boolean;
  wide?: boolean;
  action?: React.ReactNode;
}) {
  const { t } = useTranslation();
  const empty = value === "" || value === null || value === undefined;
  return (
    <div className={cn("grid min-w-0 gap-0.5", wide && "sm:col-span-2")}>
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className="flex min-w-0 items-center gap-1 text-sm">
        {empty ? (
          required ? (
            <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-400">
              {t("states.toComplete")}
            </span>
          ) : (
            <span className="text-muted-foreground">—</span>
          )
        ) : (
          <span className="min-w-0 truncate">{value}</span>
        )}
        {!empty && action}
      </dd>
    </div>
  );
}

/** Panneau latéral de modification : formulaire, puis « Annuler / Enregistrer » en bas. */
export function EditSheet({
  open,
  onClose,
  title,
  description,
  onSubmit,
  submitLabel,
  footerStart,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  /** Renvoie faux si le formulaire est invalide (le panneau reste ouvert). */
  onSubmit: () => boolean | void | Promise<boolean | void>;
  /** Par défaut : « Enregistrer ». */
  submitLabel?: string;
  /** À gauche du pied (ex. : « Retirer »). */
  footerStart?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { t } = useTranslation();
  const formId = useId();
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="w-full gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl">
        <SheetHeader className="border-b px-6 py-5 pr-12">
          <SheetTitle className="text-xl font-semibold">{title}</SheetTitle>
          {description && <SheetDescription>{description}</SheetDescription>}
        </SheetHeader>
        <form
          id={formId}
          noValidate
          className="grid min-h-0 flex-1 content-start gap-5 overflow-y-auto px-6 py-6"
          onSubmit={async (e) => {
            e.preventDefault();
            if ((await onSubmit()) !== false) onClose();
          }}
        >
          {children}
        </form>
        <SheetFooter className="flex-row items-center gap-2 border-t px-6 py-4">
          <div className="mr-auto">{footerStart}</div>
          <Button type="button" variant="ghost" onClick={onClose}>
            {t("actions.cancel")}
          </Button>
          <Button type="submit" form={formId}>
            {submitLabel ?? t("actions.save")}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

type FormFieldProps = {
  label: string;
  required?: boolean;
  hint?: React.ReactNode;
  error?: string;
  className?: string;
};

type FieldControl = { id: string; "aria-invalid"?: true; "aria-describedby"?: string };

/**
 * Libellé (avec astérisque), champ, puis aide ou erreur : la base de `TextField` et `AmountField`, et de tout autre
 * contrôle (liste, zone de texte) qui reçoit `id` et les attributs d’accessibilité (`children` en fonction). `aside` :
 * à droite du libellé (compteur de caractères…). `id` : identifiant imposé au champ (sinon généré), quand
 * `children` est un élément qui le porte déjà.
 */
export function FormField({
  id: fixedId,
  label,
  required,
  hint,
  error,
  aside,
  className,
  children,
}: FormFieldProps & {
  id?: string;
  aside?: React.ReactNode;
  children: ((control: FieldControl) => React.ReactNode) | React.ReactNode;
}) {
  const generatedId = useId();
  const id = fixedId ?? generatedId;
  const control: FieldControl = {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error || hint ? `${id}-help` : undefined,
  };
  const labelElement = (
    <label htmlFor={id} className="text-sm font-medium">
      {label}
      {required && <span className="text-destructive"> *</span>}
    </label>
  );
  return (
    <div className={cn("grid content-start gap-1.5", className)}>
      {aside ? (
        <div className="flex items-baseline justify-between gap-2">
          {labelElement}
          {aside}
        </div>
      ) : (
        labelElement
      )}
      {typeof children === "function" ? children(control) : children}
      {(error || hint) && (
        <p id={`${id}-help`} className={cn("text-xs", { "text-destructive": error, "text-muted-foreground": !error })}>
          {error ?? hint}
        </p>
      )}
    </div>
  );
}

/** Champ texte avec libellé, astérisque, aide et erreur. */
export function TextField({
  label,
  required,
  hint,
  error,
  className,
  suffix,
  ...props
}: React.ComponentProps<typeof Input> & FormFieldProps & { suffix?: React.ReactNode }) {
  return (
    <FormField label={label} required={required} hint={hint} error={error} className={className}>
      {(control) => (
        <div className="relative">
          <Input {...control} className={cn(suffix && "pr-9")} {...props} />
          {suffix && (
            <span className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm">
              {suffix}
            </span>
          )}
        </div>
      )}
    </FormField>
  );
}

/** Liste de choix avec libellé, aide et erreur ; `""` : rien de choisi (`placeholder`). */
export function SelectField<T extends string>({
  label,
  required,
  hint,
  error,
  className,
  value,
  options,
  onChange,
  placeholder,
  disabled,
}: FormFieldProps & {
  value: T | "";
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
  placeholder?: string;
  disabled?: boolean;
}) {
  return (
    <FormField label={label} required={required} hint={hint} error={error} className={className}>
      {(control) => (
        <Select items={options} value={value || null} onValueChange={(v) => v && onChange(v as T)} disabled={disabled}>
          <SelectTrigger {...control} className="w-full">
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
          <SelectContent>
            {options.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </FormField>
  );
}

/** Champ de montant (saisie « terminal de paiement », `AmountInput`) avec libellé, aide et erreur. */
export function AmountField({
  label,
  required,
  hint,
  error,
  className,
  ...props
}: React.ComponentProps<typeof AmountInput> & FormFieldProps) {
  return (
    <FormField label={label} required={required} hint={hint} error={error} className={className}>
      {(control) => <AmountInput {...control} {...props} />}
    </FormField>
  );
}
