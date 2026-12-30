"use client";

import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { CountUp, EASE, useReveal } from "../chart-kit";
import { useFormats } from "../use-formats";
import type { ChartItem } from "./shared";

type RankedBarsProps = {
  items: ChartItem[];
};

/** Barres classées : principaux clients. */
export function RankedBars({ items }: RankedBarsProps) {
  const { t } = useTranslation(["tableau-de-bord", "common"]);
  const f = useFormats();
  const [ref, shown] = useReveal<HTMLUListElement>();
  const max = Math.max(...items.map((i) => i.value));
  return (
    <ul ref={ref} className="grid gap-3" aria-label={t("cards.clients.title")}>
      {items.map((it, i) => (
        <li key={it.label} className="grid gap-1">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate">{it.label}</span>
            <span className="text-muted-foreground shrink-0 tabular-nums">
              <CountUp value={it.value} format={f.euros} start={shown} />
            </span>
          </div>
          <div className="bg-muted h-2 overflow-hidden rounded-full">
            <div
              className="h-full rounded-full"
              style={{
                background: "var(--s1)",
                width: shown ? `${(it.value / max) * 100}%` : "0%",
                transition: `width 1s ${EASE} ${i * 100}ms`,
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
