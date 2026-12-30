"use client";

import { ArrowLeftRight, Banknote, CreditCard, FileText, Store, Wallet } from "lucide-react";
import { useState } from "react";

import { Button } from "@casier/ui/components/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@casier/ui/components/sheet";
import { StatusBadge } from "@casier/ui/custom/status-badge";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { useCashJournal } from "../../application/use-cash-journal";
import { type PaymentMethodKind, vatLabel } from "../../domain/cash-journal";
import { SettingsEmptyBox } from "./shared";

const PAYMENT_KIND_ICON: Record<PaymentMethodKind, typeof Wallet> = {
  especes: Banknote,
  carte: CreditCard,
  cheque: FileText,
  virement: ArrowLeftRight,
  autre: Wallet,
};

/** Vue lecture seule (adhérent) des caisses : grille compacte + panneau latéral de détail. */
export function RegistersReadOnlyGrid() {
  const { t } = useTranslation(["journal-caisse", "common"]);
  const { state } = useCashJournal();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (state.registers.length === 0) return <SettingsEmptyBox icon={Store} text={t("settings.registers.empty")} />;

  const selected = state.registers.find((r) => r.id === selectedId) ?? null;
  const closedCountOf = (registerId: string) =>
    Object.values(state.entries).filter((e) => e.registerId === registerId && e.status === "closed").length;

  return (
    <>
      <div className="grid content-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {state.registers.map((r) => {
          const closedDays = closedCountOf(r.id);
          const codeLabel = [r.accountingCode, r.journalCode].filter(Boolean).join(" · ");
          return (
            <article key={r.id} className="bg-card flex flex-col gap-4 rounded-xl border p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="bg-primary/10 text-primary grid size-10 shrink-0 place-items-center rounded-xl">
                    <Store className="size-5" aria-hidden />
                  </span>
                  <div className="grid min-w-0">
                    <h2 className="truncate text-sm font-semibold">{r.name}</h2>
                    {codeLabel && <span className="text-muted-foreground truncate font-mono text-xs">{codeLabel}</span>}
                  </div>
                </div>
                <StatusBadge tone="success">{t("settings.registers.summary.active")}</StatusBadge>
              </div>

              <div className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 border-t pt-3 text-xs tabular-nums">
                <span>
                  <strong className="text-foreground font-semibold">{closedDays}</strong>{" "}
                  {t("settings.registers.summary.closedShort", { count: closedDays })}
                </span>
                <span>
                  <strong className="text-foreground font-semibold">{state.categories.length}</strong>{" "}
                  {t("settings.registers.summary.categoriesShort", { count: state.categories.length })}
                </span>
                <span>
                  <strong className="text-foreground font-semibold">{state.paymentMethods.length}</strong>{" "}
                  {t("settings.registers.summary.paymentsShort", { count: state.paymentMethods.length })}
                </span>
              </div>

              <Button variant="outline" size="sm" className="mt-auto w-full" onClick={() => setSelectedId(r.id)}>
                {t("settings.registers.summary.viewDetail")}
              </Button>
            </article>
          );
        })}
      </div>

      <Sheet open={selected !== null} onOpenChange={(open) => !open && setSelectedId(null)}>
        <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-md">
          {selected && (
            <>
              <SheetHeader className="border-b px-6 py-5">
                <SheetTitle>{selected.name}</SheetTitle>
                <SheetDescription className="font-mono text-xs">
                  {[selected.accountingCode, selected.journalCode].filter(Boolean).join(" · ")}
                </SheetDescription>
              </SheetHeader>

              <div className="grid flex-1 content-start gap-6 overflow-y-auto p-6">
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="bg-muted/40 grid justify-items-center gap-1 rounded-lg border px-2 py-3 text-center">
                    <span className="text-muted-foreground text-[11px] font-medium">
                      {t("settings.registers.summary.closedDays")}
                    </span>
                    <span className="text-xl font-bold tabular-nums">{closedCountOf(selected.id)}</span>
                  </div>
                  <div className="bg-muted/40 grid justify-items-center gap-1 rounded-lg border px-2 py-3 text-center">
                    <span className="text-muted-foreground text-[11px] font-medium">
                      {t("settings.registers.summary.categoriesLabel")}
                    </span>
                    <span className="text-xl font-bold tabular-nums">{state.categories.length}</span>
                  </div>
                  <div className="bg-muted/40 grid justify-items-center gap-1 rounded-lg border px-2 py-3 text-center">
                    <span className="text-muted-foreground text-[11px] font-medium">
                      {t("settings.registers.summary.activePayments")}
                    </span>
                    <span className="text-xl font-bold tabular-nums">{state.paymentMethods.length}</span>
                  </div>
                </div>

                <section className="grid gap-2.5">
                  <h3 className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                    {t("settings.registers.summary.categories")}
                  </h3>
                  {state.categories.length > 0 ? (
                    <div className="bg-card divide-y rounded-lg border">
                      {state.categories.map((c) => (
                        <div key={c.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm">
                          <div className="grid min-w-0">
                            <span className="truncate font-medium">{c.name}</span>
                            <span className="text-muted-foreground text-xs">
                              {t(`settings.goodsTypes.${c.goodsType}`)}
                            </span>
                          </div>
                          <span className="shrink-0 font-mono text-xs font-medium tabular-nums">
                            {vatLabel(c.vatRate)}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground text-sm">{t("settings.categories.empty")}</p>
                  )}
                </section>

                <section className="grid gap-2.5">
                  <h3 className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                    {t("settings.registers.summary.activePayments")}
                  </h3>
                  {state.paymentMethods.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {state.paymentMethods.map((m) => {
                        const Icon = PAYMENT_KIND_ICON[m.kind];
                        return (
                          <span
                            key={m.id}
                            className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300"
                          >
                            <Icon className="size-3.5 shrink-0" aria-hidden />
                            {m.name}
                          </span>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-muted-foreground text-sm">{t("settings.paymentMethods.empty")}</p>
                  )}
                </section>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}
