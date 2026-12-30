"use client";

import { CalendarClock, CalendarDays } from "lucide-react";
import type * as React from "react";

import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { directionContext, type InvoiceSummary, remainingOf } from "../../domain/payment";
import { useMoney } from "../use-money";

/** Récapitulatif de la facture : reste à payer en grand, montant TTC, déjà payé, émission et échéance. */
export function InvoiceSummaryCard({ invoice, today }: { invoice: InvoiceSummary; today: string }) {
  const { t } = useTranslation("banque");
  const { money, day } = useMoney();
  const late = invoice.dueAt && invoice.dueAt < today;
  const context = directionContext(invoice);
  return (
    <section className="bg-muted/40 grid gap-4 rounded-xl border p-4">
      <div>
        <p className="truncate font-semibold">{invoice.party}</p>
        {invoice.number && (
          <p className="text-muted-foreground text-sm">{t("payment.invoice", { number: invoice.number })}</p>
        )}
      </div>
      <div>
        <p className="text-muted-foreground text-xs">{t("payment.remaining", { context })}</p>
        <p className="text-3xl font-semibold tracking-tight tabular-nums">{money(remainingOf(invoice))}</p>
      </div>
      <dl className="grid gap-2 border-t pt-3 text-sm">
        <Row label={t("payment.total")} value={money(invoice.total)} />
        {invoice.paid > 0 && <Row label={t("payment.paid", { context })} value={money(-invoice.paid, "EUR", true)} />}
        <Row
          icon={<CalendarDays />}
          label={t("payment.issued")}
          value={invoice.issuedAt ? day(invoice.issuedAt) : t("payment.noDate")}
        />
        <Row
          icon={<CalendarClock />}
          label={t("payment.due")}
          value={invoice.dueAt ? day(invoice.dueAt) : t("payment.noDate")}
          className={cn(late && "text-rose-600 dark:text-rose-400")}
        />
      </dl>
    </section>
  );
}

function Row({
  icon,
  label,
  value,
  className,
}: {
  icon?: React.ReactNode;
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted-foreground flex items-center gap-2 [&_svg]:size-4">
        {icon}
        {label}
      </dt>
      <dd className={cn("font-medium tabular-nums", className)}>{value}</dd>
    </div>
  );
}
