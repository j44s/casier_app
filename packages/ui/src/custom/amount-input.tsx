"use client";

import type * as React from "react";
import { useLayoutEffect, useRef } from "react";

import {
  amountInputToCents,
  centsFromTypedDigits,
  centsToAmountInput,
  MAX_AMOUNT_CENTS,
  toCents,
} from "@casier/core/amount";
import { intlLocale } from "@casier/core/i18n";

import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "../components/input-group";
import { useLocale } from "../hooks/use-i18n";
import { cn } from "../lib/utils";

type AmountInputProps = Omit<
  React.ComponentProps<"input">,
  "value" | "defaultValue" | "onChange" | "type" | "inputMode" | "ref"
> & {
  /** Montant, en écriture canonique (« 1234,50 », ou « » si vide : voir `@casier/core/amount`). */
  value: string;
  /** Nouveau montant, en écriture canonique. */
  onValueChange: (value: string) => void;
  /** Unité affichée à droite (« € » par défaut) ; `null` pour aucune. */
  currency?: React.ReactNode;
  /** Maximum en euros : un chiffre qui le dépasserait n'est pas pris (comme un terminal de paiement). */
  max?: number;
  /** Classes du groupe (cadre) ; `className` s'applique au champ lui-même. */
  groupClassName?: string;
  /**
   * Montant proposé (écriture canonique), affiché en texte indicatif tant que le champ est vide (ex. le HT déduit du
   * TTC et de la TVA). Rien n'est saisi à la place de l'utilisateur : à l'écran de proposer de l'appliquer.
   */
  suggestion?: string;
};

/**
 * Champ de montant saisi comme sur un terminal de paiement : les chiffres remplissent le montant par la droite
 * (1 → 0,01 ; 2 → 0,12 ; 3 → 1,23), « Retour arrière » retire le dernier chiffre, et effacer jusqu'à zéro vide le
 * champ (le texte indicatif « 0,00 » reste affiché). Le curseur reste à la fin.
 * Un collage est lu comme un montant décimal (« 12,50 », « 1 234.5 € »). Affichage selon la langue (« 1 234,50 »,
 * « 1,234.50 ») ; la valeur échangée reste canonique, pour les règles de `@casier/core/amount` (`amountError`).
 */
export function AmountInput({
  value,
  onValueChange,
  currency = "€",
  max,
  className,
  groupClassName,
  suggestion,
  placeholder,
  onFocus,
  onClick,
  onPaste,
  ...props
}: AmountInputProps) {
  const locale = useLocale();
  const ref = useRef<HTMLInputElement>(null);
  const format = new Intl.NumberFormat(intlLocale(locale), { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const cents = amountInputToCents(value);
  const display = cents === null ? "" : format.format(cents / 100);
  const suggested = suggestion ? amountInputToCents(suggestion) : null;
  const limit = Math.min(MAX_AMOUNT_CENTS, max === undefined ? Infinity : toCents(max));

  const caretToEnd = () => {
    const el = ref.current;
    if (el && document.activeElement === el) el.setSelectionRange(el.value.length, el.value.length);
  };
  // Après chaque changement, le curseur revient à la fin (les chiffres entrent toujours par la droite).
  useLayoutEffect(caretToEnd, [display]);

  const commit = (next: number | null) => {
    if (next !== null && next > limit) return; // trop grand : la saisie est ignorée
    const text = centsToAmountInput(next);
    if (text !== value) onValueChange(text);
  };

  return (
    <InputGroup className={groupClassName}>
      <InputGroupInput
        ref={ref}
        inputMode="numeric"
        autoComplete="off"
        placeholder={suggested !== null ? format.format(suggested / 100) : (placeholder ?? format.format(0))}
        value={display}
        onChange={(e) => {
          const next = centsFromTypedDigits(e.target.value);
          const deleting = (e.nativeEvent as InputEvent).inputType?.startsWith("delete");
          // En effaçant, arriver à zéro vide le champ ; en tapant « 0 », on garde 0,00 (montant nul possible).
          commit(deleting && next === 0 ? null : next);
        }}
        onPaste={(e) => {
          onPaste?.(e);
          if (e.defaultPrevented) return;
          e.preventDefault();
          const pasted = amountInputToCents(e.clipboardData.getData("text"));
          if (pasted !== null) commit(pasted);
        }}
        onFocus={(e) => {
          onFocus?.(e);
          requestAnimationFrame(caretToEnd);
        }}
        onClick={(e) => {
          onClick?.(e);
          // Un clic place le curseur à la fin (une sélection faite à la souris est gardée, pour tout remplacer).
          if (e.currentTarget.selectionStart === e.currentTarget.selectionEnd) caretToEnd();
        }}
        className={cn("text-right tabular-nums", className)}
        {...props}
      />
      {currency !== null && (
        <InputGroupAddon align="inline-end">
          <InputGroupText>{currency}</InputGroupText>
        </InputGroupAddon>
      )}
    </InputGroup>
  );
}
