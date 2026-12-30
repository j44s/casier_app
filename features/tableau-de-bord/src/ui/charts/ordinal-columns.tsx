"use client";

import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { EASE, SrTable, useReveal } from "../chart-kit";
import type { ChartItem } from "./shared";

type OrdinalColumnsProps = {
  items: ChartItem[];
};

/** Colonnes ordonnées (rampe d'une seule teinte) : délais de paiement. */
export function OrdinalColumns({ items }: OrdinalColumnsProps) {
  const { t } = useTranslation(["tableau-de-bord", "common"]);
  const [ref, shown] = useReveal<HTMLDivElement>();
  const max = Math.max(...items.map((i) => i.value));
  const total = items.reduce((s, i) => s + i.value, 0);
  return (
    <div ref={ref} className="grid gap-2">
      <div className="flex h-44 items-end gap-3" role="img" aria-label={t("charts.delays.label")}>
        {items.map((it, i) => (
          <div key={it.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
            <span
              className="text-sm font-semibold tabular-nums"
              style={{ opacity: shown ? 1 : 0, transition: `opacity 0.4s ${0.6 + i * 0.1}s` }}
            >
              {it.value}
            </span>
            <div
              className="w-full max-w-16 rounded-t"
              title={t("charts.delays.bar", {
                label: it.label,
                count: it.value,
                percent: Math.round((it.value / total) * 100),
              })}
              style={{
                background: `var(--ord-${i + 1})`,
                height: shown ? `${(it.value / max) * 80}%` : "0%",
                transition: `height 0.8s ${EASE} ${i * 110}ms`,
              }}
            />
          </div>
        ))}
      </div>
      <div className="border-t pt-1.5">
        <div className="flex gap-3">
          {items.map((it) => (
            <span key={it.label} className="text-muted-foreground flex-1 text-center text-[11px] leading-tight">
              {it.label}
            </span>
          ))}
        </div>
      </div>
      <SrTable
        caption={t("cards.delays.title")}
        head={[t("charts.delays.delay"), t("charts.delays.invoices")]}
        rows={items.map((i) => [i.label, i.value])}
      />
    </div>
  );
}
