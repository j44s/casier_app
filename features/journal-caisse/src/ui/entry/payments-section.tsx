"use client";

import { amountInputToCents, formatCents } from "@casier/core/amount";
import { Badge } from "@casier/ui/components/badge";
import { AmountInput } from "@casier/ui/custom/amount-input";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";

import type { CashDayEntry, PaymentMethodConfig } from "../../domain/cash-journal";
import { centsToInput, QuickAddPopover } from "../cash-helpers";

type PaymentsSectionProps = {
  methods: readonly PaymentMethodConfig[];
  payments: CashDayEntry["payments"];
  paymentsTotal: number;
  readOnly: boolean;
  onPaymentChange: (methodId: string, cents: number) => void;
};

/** Section « Encaissements » de la saisie journalière (montant et calculatrice rapide par moyen de paiement). */
export function PaymentsSection({ methods, payments, paymentsTotal, readOnly, onPaymentChange }: PaymentsSectionProps) {
  const { t } = useTranslation("journal-caisse");
  const locale = useLocale();
  return (
    <section className="bg-card grid content-start gap-4 rounded-xl border p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold">{t("entry.payments.title")}</h2>
        <Badge variant="outline" className="px-2.5 py-1 text-xs font-semibold tabular-nums">
          {t("page.ttc", { amount: paymentsTotal > 0 ? formatCents(paymentsTotal, locale) : "— €" })}
        </Badge>
      </div>
      {methods.length === 0 ? (
        <p className="text-muted-foreground text-sm">{t("entry.payments.empty")}</p>
      ) : (
        <div className="grid gap-3">
          <div className="text-muted-foreground grid grid-cols-[1fr_8rem_2.25rem] gap-2 border-b pb-2 text-xs font-medium">
            <span>{t("entry.payments.method")}</span>
            <span className="text-right">{t("entry.payments.amount")}</span>
            <span />
          </div>
          {methods.map((m) => (
            <div key={m.id} className="grid grid-cols-[1fr_8rem_2.25rem] items-center gap-2 text-sm">
              <span className="truncate font-medium">{m.name}</span>
              <AmountInput
                disabled={readOnly}
                value={centsToInput(payments[m.id])}
                onValueChange={(v) => onPaymentChange(m.id, amountInputToCents(v) ?? 0)}
                placeholder="0,00"
                aria-label={m.name}
              />
              <QuickAddPopover disabled={readOnly} onApply={(cents) => onPaymentChange(m.id, cents)} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
