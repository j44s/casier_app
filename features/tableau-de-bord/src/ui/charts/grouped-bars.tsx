"use client";

import { useState } from "react";

import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import type { Month } from "../../domain/dashboard";
import { barPath, ChartTooltip, EASE, Legend, niceTicks, SERIES, SrTable, useReveal, useWidth } from "../chart-kit";
import { useFormats } from "../use-formats";
import { CHART_PAD } from "./shared";

type GroupedBarsProps = {
  months: Month[];
};

/** Barres groupées : chiffre d'affaires et charges par mois. */
export function GroupedBars({ months }: GroupedBarsProps) {
  const { t } = useTranslation(["tableau-de-bord", "common"]);
  const f = useFormats();
  const [wrapRef, width] = useWidth<HTMLDivElement>();
  const [revealRef, shown] = useReveal<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const height = 240;
  const ticks = niceTicks(0, Math.max(...months.flatMap((m) => [m.revenue, m.expenses])));
  const top = ticks[ticks.length - 1]!;
  const iw = Math.max(0, width - CHART_PAD.left - CHART_PAD.right);
  const ih = height - CHART_PAD.top - CHART_PAD.bottom;
  const band = iw / months.length;
  const bw = Math.max(3, Math.min(16, band * 0.3));
  const y = (v: number) => CHART_PAD.top + ih - (v / top) * ih;
  const base = y(0);
  const series = [
    { key: "revenue" as const, label: t("kpi.revenue"), color: SERIES[0]! },
    { key: "expenses" as const, label: t("kpi.expenses"), color: SERIES[1]! },
  ];

  return (
    <div className="grid gap-3">
      <Legend items={series} />
      <div
        ref={(el) => {
          wrapRef.current = el;
          revealRef.current = el;
        }}
        className="relative"
        onMouseLeave={() => setHover(null)}
      >
        {width > 0 && (
          <svg width={width} height={height} role="img" aria-label={t("cards.revenueExpenses.title")}>
            {ticks.map((tick) => (
              <g key={tick}>
                <line
                  x1={CHART_PAD.left}
                  x2={width - CHART_PAD.right}
                  y1={y(tick)}
                  y2={y(tick)}
                  stroke="var(--border)"
                />
                <text
                  x={CHART_PAD.left - 8}
                  y={y(tick)}
                  dy="0.32em"
                  textAnchor="end"
                  className="fill-muted-foreground text-[11px]"
                >
                  {f.compactEuros(tick)}
                </text>
              </g>
            ))}
            {months.map((m, i) => {
              const cx = CHART_PAD.left + band * i + band / 2;
              return (
                <g key={i} style={{ opacity: hover === null || hover === i ? 1 : 0.35, transition: "opacity 0.2s" }}>
                  {series.map((s, j) => {
                    const v = m[s.key];
                    const bx = j === 0 ? cx - bw - 1 : cx + 1;
                    return (
                      <path
                        key={s.key}
                        d={barPath(bx, y(v), bw, base - y(v))}
                        fill={s.color}
                        style={{
                          transform: `scaleY(${shown ? 1 : 0})`,
                          transformOrigin: `0 ${base}px`,
                          transition: `transform 0.8s ${EASE} ${i * 45 + j * 60}ms`,
                        }}
                      />
                    );
                  })}
                  <text
                    x={cx}
                    y={height - 6}
                    textAnchor="middle"
                    className={cn("fill-muted-foreground text-[11px]", {
                      "max-sm:hidden": months.length > 8 && i % 2 === 1,
                    })}
                  >
                    {f.monthShort(m.month)}
                  </text>
                  <rect
                    x={cx - band / 2}
                    y={CHART_PAD.top}
                    width={band}
                    height={ih}
                    fill="transparent"
                    onMouseEnter={() => setHover(i)}
                  />
                </g>
              );
            })}
            <line x1={CHART_PAD.left} x2={width - CHART_PAD.right} y1={base} y2={base} stroke="var(--zero)" />
          </svg>
        )}
        {hover !== null && (
          <ChartTooltip
            x={CHART_PAD.left + band * hover + band / 2}
            y={y(Math.max(months[hover]!.revenue, months[hover]!.expenses))}
            containerWidth={width}
            title={f.monthLong(months[hover]!.month)}
            rows={[
              ...series.map((s) => ({ label: s.label, value: f.euros(months[hover]![s.key]), color: s.color })),
              { label: t("kpi.result"), value: f.euros(months[hover]!.revenue - months[hover]!.expenses) },
            ]}
          />
        )}
        <SrTable
          caption={t("cards.revenueExpenses.title")}
          head={[t("charts.month"), t("kpi.revenue"), t("kpi.expenses")]}
          rows={months.map((m) => [f.monthLong(m.month), f.euros(m.revenue), f.euros(m.expenses)])}
        />
      </div>
    </div>
  );
}
