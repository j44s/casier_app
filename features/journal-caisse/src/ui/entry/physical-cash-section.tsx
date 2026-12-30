"use client";

import { Banknote, Calculator, MessageSquarePlus, Pencil } from "lucide-react";

import { amountInputToCents, formatCents } from "@casier/core/amount";
import { Button } from "@casier/ui/components/button";
import { Input } from "@casier/ui/components/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@casier/ui/components/tabs";
import { AmountInput } from "@casier/ui/custom/amount-input";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import {
  CASH_IN_TYPES,
  type CashDayEntry,
  type CashInType,
  CASH_OUT_TYPES,
  type CashOutType,
} from "../../domain/cash-journal";
import { centsToInput } from "../cash-helpers";

type PhysicalCashSectionProps = {
  openingBalanceCents: number | null;
  cashSales: number;
  outsTotal: number;
  insTotal: number;
  theoretical: number;
  countedCashCents: number | null;
  variance: number | null;
  cashOuts: CashDayEntry["cashOuts"];
  cashIns: CashDayEntry["cashIns"];
  openNotes: Set<string>;
  readOnly: boolean;
  onEditOpening: () => void;
  onOpenCounter: () => void;
  onCountedCashChange: (cents: number | null) => void;
  onToggleNote: (key: string) => void;
  onMovementAmountChange: <K extends "cashOuts" | "cashIns">(
    bucket: K,
    type: K extends "cashOuts" ? CashOutType : CashInType,
    raw: string,
  ) => void;
  onMovementNoteChange: <K extends "cashOuts" | "cashIns">(
    bucket: K,
    type: K extends "cashOuts" ? CashOutType : CashInType,
    note: string,
  ) => void;
};

/** Section « État de la caisse physique » : détail, mouvements d'espèces, récapitulatif et écart. */
export function PhysicalCashSection({
  openingBalanceCents,
  cashSales,
  outsTotal,
  insTotal,
  theoretical,
  countedCashCents,
  variance,
  cashOuts,
  cashIns,
  openNotes,
  readOnly,
  onEditOpening,
  onOpenCounter,
  onCountedCashChange,
  onToggleNote,
  onMovementAmountChange,
  onMovementNoteChange,
}: PhysicalCashSectionProps) {
  const { t } = useTranslation("journal-caisse");
  const locale = useLocale();
  return (
    <section className="grid gap-4">
      <h2 className="text-lg font-semibold">{t("entry.physical.title")}</h2>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        {/* Colonne gauche : Détail + Mouvements d'espèces */}
        <div className="grid min-w-0 gap-6">
          <div className="bg-card grid min-w-0 gap-3 rounded-xl border p-5">
            <h3 className="text-sm font-semibold">{t("entry.physical.detailTitle")}</h3>
            <div className="flex items-center justify-between border-b py-2 text-sm">
              <span className="flex items-center gap-1.5">
                {t("entry.physical.openingBalance")}
                {!readOnly && (
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={t("entry.physical.editOpening")}
                    onClick={onEditOpening}
                  >
                    <Pencil />
                  </Button>
                )}
              </span>
              <span className="font-medium tabular-nums">{formatCents(openingBalanceCents ?? 0, locale)}</span>
            </div>
            <div className="flex items-center justify-between py-1 text-sm">
              <span>{t("entry.physical.cashSales")}</span>
              <span className="font-medium tabular-nums">{formatCents(cashSales, locale)}</span>
            </div>
          </div>

          <div className="bg-card grid min-w-0 gap-4 rounded-xl border p-5">
            <h3 className="text-sm font-semibold">{t("entry.physical.movementsTitle")}</h3>
            <Tabs defaultValue="out" className="grid min-w-0 gap-4">
              <TabsList variant="line" className="w-full justify-start gap-6 rounded-none border-b p-0">
                <TabsTrigger value="out" className="flex-none px-1 pb-2.5 tabular-nums">
                  {t("entry.physical.outsTab", { amount: formatCents(outsTotal, locale) })}
                </TabsTrigger>
                <TabsTrigger value="in" className="flex-none px-1 pb-2.5 tabular-nums">
                  {t("entry.physical.insTab", { amount: formatCents(insTotal, locale) })}
                </TabsTrigger>
              </TabsList>

              <TabsContent value="out" className="grid min-w-0 gap-3">
                <MovementList
                  prefix="out"
                  types={CASH_OUT_TYPES}
                  lines={cashOuts}
                  openNotes={openNotes}
                  readOnly={readOnly}
                  onToggleNote={onToggleNote}
                  onAmountChange={(id, v) => onMovementAmountChange("cashOuts", id, v)}
                  onNoteChange={(id, note) => onMovementNoteChange("cashOuts", id, note)}
                />
              </TabsContent>

              <TabsContent value="in" className="grid min-w-0 gap-3">
                <MovementList
                  prefix="in"
                  types={CASH_IN_TYPES}
                  lines={cashIns}
                  openNotes={openNotes}
                  readOnly={readOnly}
                  onToggleNote={onToggleNote}
                  onAmountChange={(id, v) => onMovementAmountChange("cashIns", id, v)}
                  onNoteChange={(id, note) => onMovementNoteChange("cashIns", id, note)}
                />
              </TabsContent>
            </Tabs>
          </div>
        </div>

        {/* Colonne droite : Récapitulatif des espèces */}
        <div id="counted-cash" className="bg-card grid min-w-0 gap-4 rounded-xl border p-5">
          <div className="grid gap-1">
            <h3 className="text-sm font-semibold">{t("entry.physical.summaryTitle")}</h3>
            <p className="text-muted-foreground text-xs">{t("entry.physical.summaryHint")}</p>
          </div>

          <div className="flex items-center justify-between text-sm font-semibold">
            <span>{t("entry.physical.theoreticalBalance")}</span>
            <span className="text-base tabular-nums">{formatCents(theoretical, locale)}</span>
          </div>

          <div className="bg-muted/40 grid gap-3 rounded-xl border p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-sm font-semibold">
                <span className="bg-background text-muted-foreground grid size-7 place-items-center rounded-md border">
                  <Banknote className="size-4" />
                </span>
                {t("entry.physical.countedBalance")}
              </span>
              <Button type="button" variant="ghost" size="sm" disabled={readOnly} onClick={onOpenCounter}>
                <Calculator /> {t("entry.physical.countDrawer")}
              </Button>
            </div>
            <AmountInput
              disabled={readOnly}
              value={countedCashCents === null ? "" : centsToInput(countedCashCents)}
              onValueChange={(v) => {
                if (!v.trim()) {
                  onCountedCashChange(null);
                  return;
                }
                onCountedCashChange(amountInputToCents(v));
              }}
              placeholder="0,00"
              aria-label={t("entry.physical.countedBalance")}
            />
          </div>

          {variance !== null && (
            <div
              className={cn("flex items-center justify-between rounded-lg border px-4 py-2.5 text-sm font-medium", {
                "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400": variance === 0,
                "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400": variance !== 0,
              })}
            >
              <span>{t("entry.physical.variance")}</span>
              <span className="tabular-nums">{formatCents(variance, locale)}</span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

type MovementListProps<T extends CashOutType | CashInType> = {
  prefix: "out" | "in";
  types: readonly { id: T; noteAllowed?: boolean }[];
  lines: Partial<Record<T, { amountCents: number; note?: string }>>;
  openNotes: Set<string>;
  readOnly: boolean;
  onToggleNote: (key: string) => void;
  onAmountChange: (id: T, value: string) => void;
  onNoteChange: (id: T, note: string) => void;
};

/** Liste mutualisée des mouvements d'espèces (sorties ou entrées) avec note optionnelle. */
function MovementList<T extends CashOutType | CashInType>({
  prefix,
  types,
  lines,
  openNotes,
  readOnly,
  onToggleNote,
  onAmountChange,
  onNoteChange,
}: MovementListProps<T>) {
  const { t } = useTranslation("journal-caisse");
  return (
    <>
      {types.map((m) => {
        const line = lines[m.id];
        const noteKey = `${prefix}:${m.id}`;
        const noteOpen = openNotes.has(noteKey);
        const movementId: CashOutType | CashInType = m.id;
        const label = t(`entry.movements.${movementId}`);
        return (
          <div key={m.id} className="grid gap-1.5">
            <div className="grid grid-cols-[1fr_8rem_2.25rem] items-center gap-2 text-sm">
              <span>{label}</span>
              <AmountInput
                disabled={readOnly}
                value={centsToInput(line?.amountCents)}
                onValueChange={(v) => onAmountChange(m.id, v)}
                placeholder="0,00"
                aria-label={label}
              />
              {m.noteAllowed ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  disabled={readOnly}
                  aria-label={t("entry.physical.addNote")}
                  onClick={() => onToggleNote(noteKey)}
                >
                  <MessageSquarePlus />
                </Button>
              ) : (
                <span />
              )}
            </div>
            {m.noteAllowed && noteOpen && (
              <Input
                disabled={readOnly}
                value={line?.note ?? ""}
                onChange={(e) => onNoteChange(m.id, e.target.value)}
                placeholder={t("entry.physical.notePlaceholder")}
                className="text-xs"
              />
            )}
          </div>
        );
      })}
    </>
  );
}
