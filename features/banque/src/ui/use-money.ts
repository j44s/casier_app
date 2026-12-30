"use client";

import { useMemo } from "react";

import { formatEuros } from "@casier/core/amount";
import { formatDay, formatRelative } from "@casier/core/dates";
import { formatNumber } from "@casier/core/i18n";
import { useLocale } from "@casier/ui/hooks/use-i18n";
import type {} from "../i18n/messages";

/** Montants, jours et dates relatives, dans la langue de l'interface. */
export function useMoney() {
  const locale = useLocale();
  return useMemo(() => {
    const money = (n: number, currency = "EUR", signed = false) => formatEuros(n, locale, { currency, signed });
    /** AAAA-MM-JJ → « 12/06/2026 », sans décalage de fuseau. */
    const day = (iso: string) => formatDay(iso, locale);
    const when = (iso: string) => formatRelative(iso, new Date(), locale).toLowerCase();
    /** Nombre seul (montant d'origine suivi de sa devise) : « 1 234,5 ». */
    const number = (n: number) => formatNumber(locale, n);
    return { money, day, when, number };
  }, [locale]);
}
