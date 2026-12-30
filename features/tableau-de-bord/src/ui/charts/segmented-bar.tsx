"use client";

import { useState } from "react";

import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { EASE, SERIES, useReveal } from "../chart-kit";
import { useFormats } from "../use-formats";
import type { ChartItem } from "./shared";

type SegmentedBarProps = {
  shares: ChartItem[];
};

/** Barre segmentée (part du tout) : répartition des charges. */
export function SegmentedBar({ shares }: SegmentedBarProps) {
  const { t } = useTranslation(["tableau-de-bord", "common"]);
  const f = useFormats();
  const [ref, shown] = useReveal<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const total = shares.reduce((s, x) => s + x.value, 0);
  const pct = (v: number) => Math.round((v / total) * 100);
  return (
    <div ref={ref} className="grid gap-4">
      <div
        className="flex h-10 w-full gap-0.5 overflow-hidden rounded-md"
        role="img"
        aria-label={t("cards.expenses.title")}
      >
        {shares.map((s, i) => (
          <div
            key={s.label}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            className="h-full first:rounded-l-md last:rounded-r-md"
            title={t("charts.share", { label: s.label, amount: f.euros(s.value), percent: pct(s.value) })}
            style={{
              background: SERIES[i],
              flexGrow: shown ? s.value : 0,
              flexBasis: 0,
              opacity: hover === null || hover === i ? 1 : 0.35,
              transition: `flex-grow 1s ${EASE} ${i * 90}ms, opacity 0.2s`,
            }}
          />
        ))}
      </div>
      <ul className="grid gap-y-1.5 text-sm">
        {shares.map((s, i) => (
          <li
            key={s.label}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            className={cn("flex items-center gap-2 rounded px-1 transition-colors", { "bg-muted": hover === i })}
          >
            <span className="size-2.5 shrink-0 rounded-sm" style={{ background: SERIES[i] }} />
            <span className="min-w-0 flex-1 truncate">{s.label}</span>
            <span className="text-muted-foreground tabular-nums">{f.euros(s.value)}</span>
            <span className="w-10 text-right font-medium tabular-nums">
              {t("charts.percent", { value: pct(s.value) })}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
