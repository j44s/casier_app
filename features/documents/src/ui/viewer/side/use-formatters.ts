"use client";

import { useMemo } from "react";

import { DEMO_ACCOUNTS } from "@casier/core/demo-accounts";
import { formatDay } from "@casier/core/dates";
import { intlLocale } from "@casier/core/i18n";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";

import type { FieldValue, QualificationField } from "../../../domain/activity";
// Déclare l'espace de noms « documents » aux paquets qui affichent le viewer (messagerie) : sans cet import, ils ne
// voient pas ses clés, déclarées dans le messages.ts généré.
import type {} from "../../../i18n/messages";
import {
  DOCUMENT_TYPES,
  type DocumentType,
  INVOICE_KINDS,
  type InvoiceKind,
  PAYMENT_METHODS,
  type PaymentMethod,
  TICKET_CATEGORIES,
  type TicketCategory,
} from "../../../domain/qualification";

const AMOUNT_FIELDS: readonly QualificationField[] = ["amount", "netAmount", "vatAmount"];
const DATE_FIELDS: readonly QualificationField[] = ["date", "dueDate", "paymentDate", "processingDate"];

/** Nom d'un compte de démonstration (`undefined` si inconnu). */
export const accountName = (id?: string) => {
  const a = DEMO_ACCOUNTS.find((x) => x.id === id);
  return a ? `${a.firstName} ${a.lastName}` : undefined;
};

/**
 * Formats du panneau du viewer, dans la langue du profil : montants en euros, dates (AAAA-MM-JJ ou horodatages),
 * jour d'une activité, et valeur d'un champ de qualification (types, catégories, règlements : identifiants du domaine
 * traduits ici, ADR 0009).
 */
export function useFormatters() {
  const locale = useLocale();
  const { t } = useTranslation(["documents", "common"]);
  return useMemo(() => {
    const intl = intlLocale(locale);
    const money = new Intl.NumberFormat(intl, { style: "currency", currency: "EUR" });
    const amount = (n: number) => money.format(n);
    /** Date de pièce, d'échéance… (AAAA-MM-JJ), lue sans décalage de fuseau. */
    const day = (iso: string) => formatDay(iso, locale);
    const stamp = (t: number) => new Date(t).toLocaleString(intl, { dateStyle: "medium", timeStyle: "short" });
    const time = (t: number) => new Date(t).toLocaleTimeString(intl, { hour: "2-digit", minute: "2-digit" });
    /** En-tête d'un jour du journal : « Aujourd'hui », « Hier », sinon « lundi 7 décembre » (+ année si autre). */
    const dayHeading = (at: number, now = new Date()) => {
      const d = new Date(at);
      const yesterday = new Date(now);
      yesterday.setDate(now.getDate() - 1);
      if (d.toDateString() === now.toDateString()) return t("common:dates.groups.today");
      if (d.toDateString() === yesterday.toDateString()) return t("common:dates.groups.yesterday");
      return d.toLocaleDateString(intl, {
        weekday: "long",
        day: "numeric",
        month: "long",
        ...(d.getFullYear() !== now.getFullYear() ? { year: "numeric" } : {}),
      });
    };
    const fieldValue = (field: QualificationField, value: FieldValue | undefined): string => {
      if (value === undefined || value === "") return t("activity.none");
      if (AMOUNT_FIELDS.includes(field) && typeof value === "number") return amount(value);
      if (DATE_FIELDS.includes(field) && typeof value === "string") return day(value);
      // Valeurs d'un ancien journal : un identifiant inconnu est affiché tel quel.
      if (field === "type" && DOCUMENT_TYPES.includes(value as DocumentType))
        return t(`qualification.types.${value as DocumentType}`);
      if (field === "category" && TICKET_CATEGORIES.includes(value as TicketCategory))
        return t(`qualification.categories.${value as TicketCategory}`);
      if (field === "payment" && PAYMENT_METHODS.includes(value as PaymentMethod))
        return t(`qualification.payments.${value as PaymentMethod}`);
      if (field === "invoiceKind" && INVOICE_KINDS.includes(value as InvoiceKind))
        return t(`qualification.invoiceKinds.${value as InvoiceKind}`);
      return String(value);
    };
    return { amount, day, stamp, time, dayHeading, fieldValue };
  }, [locale, t]);
}
