"use client";

import { useState } from "react";

import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import type { Month } from "../../domain/dashboard";
import { barPath, ChartTooltip, EASE, Legend, niceTicks, SrTable, useReveal, useWidth } from "../chart-kit";
import { useFormats } from "../use-formats";
import { CHART_PAD } from "./shared";

type DivergingBarsProps = {
  months: Month[];
};

/** Barres divergentes : écart de résultat avec le même mois de l'an dernier. */
export function DivergingBars({ months }: DivergingBarsProps) {
  const { t } = useTranslation(["tableau-de-bord", "common"]);
  const f = useFormats();
  const [wrapRef, width] = useWidth<HTMLDivElement>();
  const [revealRef, shown] = useReveal<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const height = 220;
  const diffs = months.map((m) => m.revenue - m.expenses - m.lastYearResult);
  const extent = Math.max(...diffs.map(Math.abs)) * 1.1 || 1;
  const ticks = niceTicks(-extent, extent, 4);
  const lo = ticks[0]!;
  const hi = ticks[ticks.length - 1]!;
  const iw = Math.max(0, width - CHART_PAD.left - CHART_PAD.right);
  const ih = height - CHART_PAD.top - CHART_PAD.bottom;
  const band = iw / months.length;
  const bw = Math.max(4, Math.min(22, band * 0.55));
  const y = (v: number) => CHART_PAD.top + ((hi - v) / (hi - lo)) * ih;
  const zero = y(0);
  const iMax = diffs.indexOf(Math.max(...diffs));
  const iMin = diffs.indexOf(Math.min(...diffs));

  return (
    <div className="grid gap-3">
      <Legend
        items={[
          { label: t("charts.lastYear.better"), color: "var(--pos)" },
          { label: t("charts.lastYear.worse"), color: "var(--neg)" },
        ]}
      />
      <div
        ref={(el) => {
          wrapRef.current = el;
          revealRef.current = el;
        }}
        className="relative"
        onMouseLeave={() => setHover(null)}
      >
        {width > 0 && (
          <svg width={width} height={height} role="img" aria-label={t("charts.lastYear.label")}>
            {ticks.map((tick) => (
              <g key={tick}>
                <line
                  x1={CHART_PAD.left}
                  x2={width - CHART_PAD.right}
                  y1={y(tick)}
                  y2={y(tick)}
                  stroke={tick === 0 ? "var(--zero)" : "var(--border)"}
                />
                <text
                  x={CHART_PAD.left - 8}
                  y={y(tick)}
                  dy="0.32em"
                  textAnchor="end"
                  className="fill-muted-foreground text-[11px]"
                >
                  {tick > 0 ? "+" : ""}
                  {f.compactEuros(tick)}
                </text>
              </g>
            ))}
            {diffs.map((d, i) => {
              const cx = CHART_PAD.left + band * i + band / 2;
              const h = Math.abs(y(d) - zero);
              const up = d >= 0;
              return (
                <g key={i} style={{ opacity: hover === null || hover === i ? 1 : 0.35, transition: "opacity 0.2s" }}>
                  <path
                    d={barPath(cx - bw / 2, up ? zero - h : zero, bw, h, !up)}
                    fill={up ? "var(--pos)" : "var(--neg)"}
                    style={{
                      transform: `scaleY(${shown ? 1 : 0})`,
                      transformOrigin: `0 ${zero}px`,
                      transition: `transform 0.7s ${EASE} ${i * 50}ms`,
                    }}
                  />
                  {(i === iMax || i === iMin) && (
                    <text
                      x={cx}
                      y={up ? zero - h - 6 : zero + h + 14}
                      textAnchor="middle"
                      className="fill-foreground text-[11px] font-medium"
                      style={{ opacity: shown ? 1 : 0, transition: "opacity 0.4s 0.9s" }}
                    >
                      {d > 0 ? "+" : ""}
                      {f.compactEuros(d)}
                    </text>
                  )}
                  <text
                    x={cx}
                    y={height - 6}
                    textAnchor="middle"
                    className={cn("fill-muted-foreground text-[11px]", {
                      "max-sm:hidden": months.length > 8 && i % 2 === 1,
                    })}
                  >
                    {f.monthShort(months[i]!.month)}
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
          </svg>
        )}
        {hover !== null && (
          <ChartTooltip
            x={CHART_PAD.left + band * hover + band / 2}
            y={y(diffs[hover]!)}
            containerWidth={width}
            title={f.monthLong(months[hover]!.month)}
            rows={[
              { label: t("kpi.result"), value: f.euros(months[hover]!.revenue - months[hover]!.expenses) },
              { label: t("charts.lastYear.previous"), value: f.euros(months[hover]!.lastYearResult) },
              {
                label: t("charts.lastYear.gap"),
                value: `${diffs[hover]! > 0 ? "+" : ""}${f.euros(diffs[hover]!)}`,
                color: diffs[hover]! >= 0 ? "var(--pos)" : "var(--neg)",
              },
            ]}
          />
        )}
        <SrTable
          caption={t("charts.lastYear.caption")}
          head={[t("charts.month"), t("kpi.result"), t("charts.lastYear.previous"), t("charts.lastYear.gap")]}
          rows={months.map((m, i) => [
            f.monthLong(m.month),
            f.euros(m.revenue - m.expenses),
            f.euros(m.lastYearResult),
            f.euros(diffs[i]!),
          ])}
        />
      </div>
    </div>
  );
}
