"use client";

import { formatCents } from "@casier/core/amount";
import { Badge } from "@casier/ui/components/badge";
import { Input } from "@casier/ui/components/input";
import { AmountInput } from "@casier/ui/custom/amount-input";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";

import { type CashDayEntry, type ProductCategory, vatLabel } from "../../domain/cash-journal";
import { centsToInput } from "../cash-helpers";

type SalesSectionProps = {
  categories: readonly ProductCategory[];
  sales: CashDayEntry["sales"];
  salesTotal: number;
  readOnly: boolean;
  onQuantityChange: (categoryId: string, raw: string) => void;
  onAmountChange: (categoryId: string, raw: string) => void;
};

/** Section « Ventes » de la saisie journalière (quantité et montant TTC par catégorie). */
export function SalesSection({
  categories,
  sales,
  salesTotal,
  readOnly,
  onQuantityChange,
  onAmountChange,
}: SalesSectionProps) {
  const { t } = useTranslation("journal-caisse");
  const locale = useLocale();
  return (
    <section className="bg-card grid content-start gap-4 rounded-xl border p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold">{t("entry.sales.title")}</h2>
        <Badge variant="outline" className="px-2.5 py-1 text-xs font-semibold tabular-nums">
          {t("page.ttc", { amount: salesTotal > 0 ? formatCents(salesTotal, locale) : "— €" })}
        </Badge>
      </div>
      {categories.length === 0 ? (
        <p className="text-muted-foreground text-sm">{t("entry.sales.empty")}</p>
      ) : (
        <div className="grid gap-3">
          <div className="text-muted-foreground hidden grid-cols-[1fr_3.5rem_5rem_7.5rem] gap-2 border-b pb-2 text-xs font-medium sm:grid">
            <span>{t("entry.sales.category")}</span>
            <span className="text-center">{t("entry.sales.vat")}</span>
            <span className="text-right">{t("entry.sales.quantity")}</span>
            <span className="text-right">{t("entry.sales.amount")}</span>
          </div>
          {categories.map((cat) => {
            const line = sales[cat.id];
            return (
              <div
                key={cat.id}
                className="grid gap-2 border-b pb-3 text-sm last:border-0 last:pb-0 sm:grid-cols-[1fr_3.5rem_5rem_7.5rem] sm:items-center sm:border-0 sm:pb-0"
              >
                <div className="flex items-center justify-between gap-2 sm:contents">
                  <span className="truncate font-medium">{cat.name}</span>
                  <span className="text-muted-foreground text-center text-xs tabular-nums">
                    {vatLabel(cat.vatRate)}
                  </span>
                </div>
                <div className="grid grid-cols-[5.5rem_1fr] gap-2 sm:contents">
                  <Input
                    type="number"
                    min={0}
                    inputMode="numeric"
                    disabled={readOnly}
                    value={line?.quantity ? String(line.quantity) : ""}
                    placeholder="0"
                    onChange={(e) => onQuantityChange(cat.id, e.target.value)}
                    className="h-9 text-right tabular-nums"
                    aria-label={`${cat.name} - ${t("entry.sales.quantity")}`}
                  />
                  <AmountInput
                    disabled={readOnly}
                    value={centsToInput(line?.amountCents)}
                    onValueChange={(v) => onAmountChange(cat.id, v)}
                    placeholder="0,00"
                    aria-label={`${cat.name} - ${t("entry.sales.amount")}`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
