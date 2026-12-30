"use client";

import { useMemo } from "react";

import { intlLocale } from "@casier/core/i18n";
import { useLocale } from "@casier/ui/hooks/use-i18n";

import { compactEuros, euros } from "../domain/dashboard";

/** Montants, mois et dates du tableau de bord, dans la langue de l'interface. */
export function useFormats() {
  const locale = useLocale();
  return useMemo(() => {
    const intl = intlLocale(locale);
    const monthDate = (month: string) => new Date(`${month}-01T12:00:00`);
    const dayDate = (iso: string) => new Date(`${iso}T12:00:00`);
    return {
      euros: (n: number) => euros(n, locale),
      compactEuros: (n: number) => compactEuros(n, locale),
      /** AAAA-MM → « déc. » */
      monthShort: (month: string) => monthDate(month).toLocaleDateString(intl, { month: "short" }),
      /** AAAA-MM → « décembre 2026 » */
      monthLong: (month: string) => monthDate(month).toLocaleDateString(intl, { month: "long", year: "numeric" }),
      /** AAAA-MM-JJ → « 12 décembre » */
      dayMonth: (iso: string) => dayDate(iso).toLocaleDateString(intl, { day: "numeric", month: "long" }),
      /** AAAA-MM-JJ → « samedi 12 décembre » */
      dayLong: (iso: string) =>
        dayDate(iso).toLocaleDateString(intl, { weekday: "long", day: "numeric", month: "long" }),
      /** AAAA-MM-JJ → « déc. » */
      dayMonthShort: (iso: string) => dayDate(iso).toLocaleDateString(intl, { month: "short" }),
      /** Jour de la semaine abrégé, 0 = lundi : « lun. » */
      weekdayShort: (index: number) => new Date(2024, 0, 1 + index, 12).toLocaleDateString(intl, { weekday: "short" }),
    };
  }, [locale]);
}
