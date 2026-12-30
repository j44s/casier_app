"use client";

import { Info } from "lucide-react";

import { formatCents } from "@casier/core/amount";
import { Alert, AlertDescription, AlertTitle } from "@casier/ui/components/alert";
import { Button } from "@casier/ui/components/button";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import type { CashDayEntry } from "../../domain/cash-journal";

type ClosingBlockerId = "missingCountedCash" | "unbalanced" | "missingOpening";

type EntryFooterProps = {
  status: CashDayEntry["status"];
  isRest: boolean;
  readOnly: boolean;
  blockers: readonly ClosingBlockerId[];
  salesTotal: number;
  paymentsTotal: number;
  hasAnyAmount: boolean;
  balanced: boolean;
  onSave: () => void;
  onClose: () => void;
};

/** Barre de validation fixe en bas de la saisie journalière (étapes restantes, équilibre, actions). */
export function EntryFooter({
  status,
  isRest,
  readOnly,
  blockers,
  salesTotal,
  paymentsTotal,
  hasAnyAmount,
  balanced,
  onSave,
  onClose,
}: EntryFooterProps) {
  const { t } = useTranslation("journal-caisse");
  const locale = useLocale();
  return (
    <div className="bg-background/95 sticky bottom-2 z-10 grid gap-3 rounded-xl border p-3.5 shadow-sm backdrop-blur sm:p-4">
      {!isRest && status !== "closed" && blockers.length > 0 && (
        <Alert className="bg-muted/60 border-transparent py-2.5">
          <Info className="text-muted-foreground" />
          <AlertTitle className="text-sm">{t("entry.footer.stepsRemaining", { count: blockers.length })}</AlertTitle>
          <AlertDescription className="hidden sm:block">
            <ul className="list-inside list-disc text-xs">
              {blockers.map((b) => (
                <li key={b}>{t(`entry.footer.blockers.${b}`)}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-sm sm:gap-4">
          <div className="grid">
            <span className="text-xs font-medium sm:text-sm">{t("entry.footer.totalSales")}</span>
            <span className="text-muted-foreground text-xs tabular-nums">
              {hasAnyAmount ? formatCents(salesTotal, locale) : t("entry.footer.noEntry")}
            </span>
          </div>
          <span className={cn("text-base font-bold sm:text-lg", { "text-destructive": hasAnyAmount && !balanced })}>
            =
          </span>
          <div className="grid">
            <span className="text-xs font-medium sm:text-sm">{t("entry.footer.totalPayments")}</span>
            <span className="text-muted-foreground text-xs tabular-nums">
              {hasAnyAmount ? formatCents(paymentsTotal, locale) : t("entry.footer.noEntry")}
            </span>
          </div>
        </div>

        <div className="flex w-full items-center gap-2 sm:w-auto">
          <Button type="button" variant="outline" disabled={readOnly} onClick={onSave} className="flex-1 sm:flex-none">
            {t("entry.footer.save")}
          </Button>
          {!isRest && status !== "closed" && (
            <Button
              type="button"
              disabled={readOnly || blockers.length > 0}
              onClick={onClose}
              className="flex-1 sm:flex-none"
            >
              {t("entry.footer.close")}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
