"use client";

import { ArrowLeft, Info } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { useServices } from "@casier/account/lib/access-store";
import { amountInputToCents } from "@casier/core/amount";
import { formatLongDay } from "@casier/core/dates";
import { Alert, AlertDescription } from "@casier/ui/components/alert";
import { Button } from "@casier/ui/components/button";
import { Switch } from "@casier/ui/components/switch";
import { StatusBadge, type StatusTone } from "@casier/ui/custom/status-badge";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";

import { useCashJournal } from "../application/use-cash-journal";
import {
  type CashDayEntry,
  type CashInType,
  type CashOutType,
  cashInsTotalCents,
  cashOutsTotalCents,
  cashPaymentsCents,
  cashVarianceCents,
  closingBlockers,
  createEmptyEntry,
  entryKey,
  paymentsTotalCents,
  previousClosingCash,
  salesTotalCents,
  theoreticalCashCents,
} from "../domain/cash-journal";
import { DrawerCounterDialog, OpeningBalanceDialog } from "./cash-helpers";
import { EntryFooter } from "./entry/entry-footer";
import { LockedEntryView } from "./entry/locked-entry-view";
import { PaymentsSection } from "./entry/payments-section";
import { PhysicalCashSection } from "./entry/physical-cash-section";
import { SalesSection } from "./entry/sales-section";

const STATUS_TONES: Record<CashDayEntry["status"], StatusTone> = {
  open: "danger",
  closed: "success",
  rest: "neutral",
};

type CashJournalEntryViewProps = {
  date: string;
  registerId?: string;
  /** Date d'un jour antérieur non clôturé bloquant la saisie de cette caisse. */
  blockedBy?: string | null;
  onSelectDate?: (nextDate: string, nextRegisterId?: string) => void;
  /** Masque l'en-tête principal lorsqu'il est affiché dans les onglets de `CashJournalEntryWorkspace`. */
  embedded?: boolean;
};

/**
 * Écran de saisie journalière (Z de caisse) : modale de fond de caisse initial, Ventes, Encaissements,
 * État de la caisse physique (détail, mouvements d'espèces, récapitulatif et compteur), et barre de clôture.
 */
export function CashJournalEntryView({
  date,
  registerId,
  blockedBy = null,
  onSelectDate,
  embedded = false,
}: CashJournalEntryViewProps) {
  const { t } = useTranslation(["journal-caisse", "common"]);
  const locale = useLocale();
  const { can } = useServices();
  const { state, saveEntry } = useCashJournal();

  const register = state.registers.find((r) => r.id === registerId) ?? state.registers[0] ?? null;
  const stored = register ? state.entries[entryKey(register.id, date)] : undefined;
  const [canCreate, canUpdate] = can([
    ["journal-caisse-saisie", "create"],
    ["journal-caisse-saisie", "update"],
  ]);
  const canWrite = stored ? canUpdate : canCreate || canUpdate;

  const [draft, setDraft] = useState<CashDayEntry>(() =>
    stored ? structuredClone(stored) : createEmptyEntry(register?.id ?? "", date, new Date().toISOString()),
  );
  const [openingModalOpen, setOpeningModalOpen] = useState(
    () =>
      Boolean(register) &&
      !blockedBy &&
      (draft.openingBalanceCents === null || draft.openingBalanceCents === 0) &&
      draft.status === "open" &&
      canWrite,
  );
  const [counterOpen, setCounterOpen] = useState(false);
  const [openNotes, setOpenNotes] = useState<Set<string>>(() => {
    const init = new Set<string>();
    for (const [k, v] of Object.entries(draft.cashOuts)) if (v?.note) init.add(`out:${k}`);
    for (const [k, v] of Object.entries(draft.cashIns)) if (v?.note) init.add(`in:${k}`);
    return init;
  });

  const dateLabel = useMemo(() => formatLongDay(date, locale), [date, locale]);
  const previousClosing = useMemo(
    () => (register ? previousClosingCash(state, register.id, date) : null),
    [state, register, date],
  );
  const previousClosingDateLabel = useMemo(
    () => (previousClosing ? formatLongDay(previousClosing.date, locale) : null),
    [previousClosing, locale],
  );
  const blockedByLabel = useMemo(() => (blockedBy ? formatLongDay(blockedBy, locale) : null), [blockedBy, locale]);

  if (!register) {
    return (
      <div className="grid gap-4">
        <Button
          variant="outline"
          size="icon"
          aria-label={t("entry.back")}
          nativeButton={false}
          render={<Link href="/journal-caisse" />}
        >
          <ArrowLeft />
        </Button>
        <p className="text-muted-foreground text-sm">{t("settings.registers.empty")}</p>
      </div>
    );
  }

  const readOnly = !canWrite || draft.status === "closed" || Boolean(blockedBy);
  const isRest = draft.status === "rest";
  const salesTotal = salesTotalCents(draft, state.categories);
  const paymentsTotal = paymentsTotalCents(draft, state.paymentMethods);
  const cashSales = cashPaymentsCents(draft, state.paymentMethods);
  const outsTotal = cashOutsTotalCents(draft);
  const insTotal = cashInsTotalCents(draft);
  const theoretical = theoreticalCashCents(draft, state.paymentMethods);
  const variance = cashVarianceCents(draft, state.paymentMethods);
  const blockers = closingBlockers(draft, state.categories, state.paymentMethods);
  const hasAnyAmount = salesTotal > 0 || paymentsTotal > 0;
  const balanced = salesTotal === paymentsTotal;

  const setSaleQty = (catId: string, raw: string) => {
    const quantity = Math.max(0, Math.floor(Number(raw) || 0));
    setDraft((prev) => ({
      ...prev,
      sales: { ...prev.sales, [catId]: { quantity, amountCents: prev.sales[catId]?.amountCents ?? 0 } },
    }));
  };
  const setSaleAmount = (catId: string, raw: string) => {
    const parsed = amountInputToCents(raw);
    setDraft((prev) => ({
      ...prev,
      sales: { ...prev.sales, [catId]: { quantity: prev.sales[catId]?.quantity ?? 0, amountCents: parsed ?? 0 } },
    }));
  };
  const setPaymentAmount = (methodId: string, cents: number) => {
    setDraft((prev) => ({ ...prev, payments: { ...prev.payments, [methodId]: Math.max(0, cents) } }));
  };
  const setMovementAmount = <K extends "cashOuts" | "cashIns">(
    bucket: K,
    type: K extends "cashOuts" ? CashOutType : CashInType,
    raw: string,
  ) => {
    const parsed = Math.max(0, amountInputToCents(raw) ?? 0);
    setDraft((prev) => {
      const current = prev[bucket] as Partial<Record<string, { amountCents: number; note?: string }>>;
      return { ...prev, [bucket]: { ...current, [type]: { ...current[type], amountCents: parsed } } };
    });
  };
  const setMovementNote = <K extends "cashOuts" | "cashIns">(
    bucket: K,
    type: K extends "cashOuts" ? CashOutType : CashInType,
    note: string,
  ) => {
    setDraft((prev) => {
      const current = prev[bucket] as Partial<Record<string, { amountCents: number; note?: string }>>;
      return {
        ...prev,
        [bucket]: { ...current, [type]: { amountCents: current[type]?.amountCents ?? 0, note } },
      };
    });
  };
  const toggleNote = (id: string) =>
    setOpenNotes((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleRest = (checked: boolean) => {
    const next: CashDayEntry = { ...draft, status: checked ? "rest" : "open" };
    setDraft(next);
    saveEntry(next);
  };
  const handleSave = () => {
    saveEntry(draft);
    toast.success(t("entry.footer.saved"));
  };
  const handleClose = () => {
    if (blockers.length > 0 || isRest) return;
    const closed: CashDayEntry = { ...draft, status: "closed", closedAt: new Date().toISOString() };
    setDraft(closed);
    saveEntry(closed);
    toast.success(t("entry.footer.closed"));
  };

  if (blockedBy && blockedByLabel && draft.status !== "closed") {
    return (
      <LockedEntryView
        dateLabel={dateLabel}
        registerId={register.id}
        registerName={register.name}
        blockedBy={blockedBy}
        blockedByLabel={blockedByLabel}
        embedded={embedded}
        onSelectDate={onSelectDate}
      />
    );
  }

  return (
    <div className="grid gap-6 pb-8">
      <div className="grid gap-3">
        {embedded ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex w-fit items-center gap-3 text-sm">
              <span>{t("entry.restToggle")}</span>
              <Switch checked={isRest} disabled={readOnly} onCheckedChange={toggleRest} />
            </label>
            <StatusBadge tone={STATUS_TONES[draft.status]}>{t(`entry.status.${draft.status}`)}</StatusBadge>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="outline"
                size="icon"
                aria-label={t("entry.back")}
                nativeButton={false}
                render={<Link href="/journal-caisse" />}
              >
                <ArrowLeft />
              </Button>
              <h1 className="text-2xl font-semibold">{t("entry.title", { date: dateLabel })}</h1>
              <StatusBadge tone={STATUS_TONES[draft.status]}>{t(`entry.status.${draft.status}`)}</StatusBadge>
              <span className="text-muted-foreground ml-auto text-sm">{register.name}</span>
            </div>

            <label className="flex w-fit items-center gap-3 text-sm">
              <span>{t("entry.restToggle")}</span>
              <Switch checked={isRest} disabled={readOnly} onCheckedChange={toggleRest} />
            </label>
          </>
        )}
      </div>

      {draft.status === "closed" ? (
        <Alert>
          <Info />
          <AlertDescription>{t("entry.closedNotice")}</AlertDescription>
        </Alert>
      ) : !canWrite && !blockedBy ? (
        <Alert>
          <Info />
          <AlertDescription>{t("entry.readOnlyNotice")}</AlertDescription>
        </Alert>
      ) : null}

      {isRest ? (
        <Alert>
          <Info />
          <AlertDescription>{t("entry.restNotice")}</AlertDescription>
        </Alert>
      ) : (
        <>
          <div id="sales-section" className="grid gap-6 lg:grid-cols-2">
            <SalesSection
              categories={state.categories}
              sales={draft.sales}
              salesTotal={salesTotal}
              readOnly={readOnly}
              onQuantityChange={setSaleQty}
              onAmountChange={setSaleAmount}
            />
            <PaymentsSection
              methods={state.paymentMethods}
              payments={draft.payments}
              paymentsTotal={paymentsTotal}
              readOnly={readOnly}
              onPaymentChange={setPaymentAmount}
            />
          </div>

          <PhysicalCashSection
            openingBalanceCents={draft.openingBalanceCents}
            cashSales={cashSales}
            outsTotal={outsTotal}
            insTotal={insTotal}
            theoretical={theoretical}
            countedCashCents={draft.countedCashCents}
            variance={variance}
            cashOuts={draft.cashOuts}
            cashIns={draft.cashIns}
            openNotes={openNotes}
            readOnly={readOnly}
            onEditOpening={() => setOpeningModalOpen(true)}
            onOpenCounter={() => setCounterOpen(true)}
            onCountedCashChange={(cents) => setDraft((prev) => ({ ...prev, countedCashCents: cents }))}
            onToggleNote={toggleNote}
            onMovementAmountChange={setMovementAmount}
            onMovementNoteChange={setMovementNote}
          />
        </>
      )}

      <EntryFooter
        status={draft.status}
        isRest={isRest}
        readOnly={readOnly}
        blockers={blockers}
        salesTotal={salesTotal}
        paymentsTotal={paymentsTotal}
        hasAnyAmount={hasAnyAmount}
        balanced={balanced}
        onSave={handleSave}
        onClose={handleClose}
      />

      <OpeningBalanceDialog
        open={openingModalOpen}
        initialCents={draft.openingBalanceCents ?? previousClosing?.cents ?? null}
        carriedOverFrom={
          draft.openingBalanceCents === null && previousClosing && previousClosingDateLabel
            ? { dateLabel: previousClosingDateLabel, cents: previousClosing.cents }
            : null
        }
        onOpenChange={setOpeningModalOpen}
        onConfirm={(cents) => {
          const next = { ...draft, openingBalanceCents: cents };
          setDraft(next);
          saveEntry(next);
        }}
      />

      <DrawerCounterDialog
        open={counterOpen}
        onOpenChange={setCounterOpen}
        onApply={(cents) => setDraft((prev) => ({ ...prev, countedCashCents: cents }))}
      />
    </div>
  );
}
