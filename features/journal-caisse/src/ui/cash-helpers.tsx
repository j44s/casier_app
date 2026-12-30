"use client";

import { ArrowLeft, Calculator } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { amountInputToCents, centsToAmountInput, formatCents } from "@casier/core/amount";
import { Button } from "@casier/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@casier/ui/components/dialog";
import { Input } from "@casier/ui/components/input";
import { Popover, PopoverContent, PopoverTrigger } from "@casier/ui/components/popover";
import { Textarea } from "@casier/ui/components/textarea";
import { AmountInput } from "@casier/ui/custom/amount-input";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { countDenominationsCents, EUR_BILLS, EUR_COINS } from "../domain/cash-journal";

/** Formate un montant en centimes en chaîne canonique d'édition (« 123,00 », vide pour `0` / absent). */
export const centsToInput = (cents: number | null | undefined) =>
  cents === null || cents === undefined || cents === 0 ? "" : centsToAmountInput(cents);

type OpeningBalanceDialogProps = {
  open: boolean;
  initialCents: number | null;
  /** Origine du montant prérempli (ex. solde compté de la dernière journée clôturée). */
  carriedOverFrom?: { dateLabel: string; cents: number } | null;
  onOpenChange: (open: boolean) => void;
  onConfirm: (cents: number) => void;
};

/** Modale « Fond de caisse initial » affichée à l'ouverture d'une journée sans solde d'ouverture validé. */
export function OpeningBalanceDialog({
  open,
  initialCents,
  carriedOverFrom = null,
  onOpenChange,
  onConfirm,
}: OpeningBalanceDialogProps) {
  const { t } = useTranslation("journal-caisse");
  const locale = useLocale();
  const [value, setValue] = useState(() => centsToInput(initialCents));
  const [showError, setShowError] = useState(false);

  const parsedCents = amountInputToCents(value);
  const canClose = parsedCents !== null && parsedCents > 0;
  const isZeroTyped = parsedCents === 0;
  const hasError = !canClose && (showError || isZeroTyped);

  const submit = () => {
    if (!canClose) {
      setShowError(true);
      return;
    }
    setShowError(false);
    onConfirm(parsedCents);
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      disablePointerDismissal={!canClose}
      onOpenChange={(nextOpen, eventDetails) => {
        if (!nextOpen && !canClose) {
          eventDetails.cancel();
          setShowError(true);
          return;
        }
        setShowError(false);
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="sm:max-w-md" showCloseButton={canClose}>
        <form
          className="grid gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <DialogHeader>
            <DialogTitle>{t("entry.openingModal.title")}</DialogTitle>
            <DialogDescription>{t("entry.openingModal.description")}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <AmountInput
              value={value}
              onValueChange={(next) => {
                setValue(next);
                if (showError) {
                  const nextCents = amountInputToCents(next);
                  if (nextCents !== null && nextCents > 0) setShowError(false);
                }
              }}
              placeholder="0,00"
              aria-invalid={hasError}
              autoFocus
            />
            {hasError ? (
              <p className="text-xs text-destructive" role="alert">
                {t("entry.openingModal.errorRequired")}
              </p>
            ) : (
              carriedOverFrom &&
              carriedOverFrom.cents > 0 && (
                <p className="text-muted-foreground text-xs">
                  {t("entry.openingModal.carriedOver", {
                    date: carriedOverFrom.dateLabel,
                    amount: formatCents(carriedOverFrom.cents, locale),
                  })}
                </p>
              )
            )}
          </div>
          <DialogFooter className={cn({ "sm:justify-between": !canClose })}>
            {!canClose && (
              <Button variant="ghost" nativeButton={false} render={<Link href="/journal-caisse" />}>
                <ArrowLeft className="size-4" />
                {t("entry.openingModal.backToCalendar")}
              </Button>
            )}
            <Button type="submit" disabled={!canClose}>
              {t("entry.openingModal.submit")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

type DrawerCounterDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onApply: (cents: number) => void;
};

/** Compteur de billets et pièces en euros (« Compter la caisse »). */
export function DrawerCounterDialog({ open, onOpenChange, onApply }: DrawerCounterDialogProps) {
  const { t } = useTranslation("journal-caisse");
  const locale = useLocale();
  const [counts, setCounts] = useState<Record<number, number>>({});
  const total = useMemo(() => countDenominationsCents(counts), [counts]);

  const setQty = (value: number, raw: string) => {
    const parsed = Math.max(0, Math.floor(Number(raw) || 0));
    setCounts((prev) => ({ ...prev, [value]: parsed }));
  };

  const renderRow = (value: number) => {
    const qty = counts[value] ?? 0;
    return (
      <div key={value} className="grid grid-cols-[1fr_5rem_6rem] items-center gap-2 text-sm">
        <span className="tabular-nums">{formatCents(value, locale)}</span>
        <Input
          type="number"
          min={0}
          inputMode="numeric"
          value={qty === 0 ? "" : String(qty)}
          placeholder="0"
          onChange={(e) => setQty(value, e.target.value)}
          className="h-8 text-right tabular-nums"
          aria-label={formatCents(value, locale)}
        />
        <span className="text-muted-foreground text-right text-xs tabular-nums">
          {formatCents(value * qty, locale)}
        </span>
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{t("entry.physical.countDrawer")}</DialogTitle>
          <DialogDescription>{t("entry.physical.summaryHint")}</DialogDescription>
        </DialogHeader>

        <div className="grid gap-6 sm:grid-cols-2">
          <div className="grid content-start gap-2">
            <h3 className="text-muted-foreground text-xs font-semibold uppercase tracking-wide">
              {t("entry.physical.bills")}
            </h3>
            {EUR_BILLS.map(renderRow)}
          </div>
          <div className="grid content-start gap-2">
            <h3 className="text-muted-foreground text-xs font-semibold uppercase tracking-wide">
              {t("entry.physical.coins")}
            </h3>
            {EUR_COINS.map(renderRow)}
          </div>
        </div>

        <div className="bg-muted/50 flex items-center justify-between rounded-lg border px-4 py-3 text-sm">
          <span className="font-medium">{t("entry.physical.countTotal")}</span>
          <span className="text-lg font-semibold tabular-nums">{formatCents(total, locale)}</span>
        </div>

        <DialogFooter>
          <Button
            type="button"
            onClick={() => {
              onApply(total);
              onOpenChange(false);
            }}
          >
            {t("entry.physical.useTotal")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

type QuickAddPopoverProps = {
  disabled?: boolean;
  onApply: (cents: number) => void;
};

/** Mini-calculatrice d'addition rapide à côté d'un champ d'encaissement. */
export function QuickAddPopover({ disabled, onApply }: QuickAddPopoverProps) {
  const { t } = useTranslation("journal-caisse");
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [raw, setRaw] = useState("");

  const total = useMemo(() => {
    let sum = 0;
    for (const line of raw.split(/[\n+;]+/)) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      const cents = amountInputToCents(trimmed);
      if (cents !== null) sum += cents;
    }
    return sum;
  }, [raw]);

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setRaw("");
      }}
    >
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            disabled={disabled}
            aria-label={t("entry.payments.quickAdd")}
            title={t("entry.payments.quickAdd")}
          />
        }
      >
        <Calculator />
      </PopoverTrigger>
      <PopoverContent align="end" className="grid w-64 gap-3 p-3">
        <div className="grid gap-1">
          <span className="text-sm font-medium">{t("entry.payments.quickAdd")}</span>
          <span className="text-muted-foreground text-xs">{t("entry.payments.quickAddHint")}</span>
        </div>
        <Textarea
          rows={4}
          autoFocus
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          placeholder={"12,50\n34,00\n8,20"}
          className="font-mono text-sm"
        />
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">{t("entry.payments.quickAddTotal")}</span>
          <span className="font-semibold tabular-nums">{formatCents(total, locale)}</span>
        </div>
        <Button
          type="button"
          size="sm"
          onClick={() => {
            onApply(total);
            setOpen(false);
            setRaw("");
          }}
        >
          {t("entry.payments.apply")}
        </Button>
      </PopoverContent>
    </Popover>
  );
}
