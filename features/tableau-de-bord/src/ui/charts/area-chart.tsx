"use client";

import { useState } from "react";

import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import type { Month } from "../../domain/dashboard";
import { ChartTooltip, EASE, niceTicks, SrTable, useReveal, useWidth } from "../chart-kit";
import { useFormats } from "../use-formats";
import { CHART_PAD } from "./shared";

type AreaChartProps = {
  months: Month[];
};

/** Courbe (aire) avec réticule : trésorerie en fin de mois. */
export function AreaChart({ months }: AreaChartProps) {
  const { t } = useTranslation(["tableau-de-bord", "common"]);
  const f = useFormats();
  const [wrapRef, width] = useWidth<HTMLDivElement>();
  const [revealRef, shown] = useReveal<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const height = 230;
  const values = months.map((m) => m.cash);
  const ticks = niceTicks(0, Math.max(...values) * 1.05);
  const top = ticks[ticks.length - 1]!;
  const iw = Math.max(0, width - CHART_PAD.left - CHART_PAD.right);
  const ih = height - CHART_PAD.top - CHART_PAD.bottom;
  const x = (i: number) => CHART_PAD.left + (months.length === 1 ? iw / 2 : (i / (months.length - 1)) * iw);
  const y = (v: number) => CHART_PAD.top + ih - (v / top) * ih;
  const line = values.map((v, i) => `${i ? "L" : "M"}${x(i)},${y(v)}`).join("");
  const area = `${line}L${x(values.length - 1)},${y(0)}L${x(0)},${y(0)}Z`;
  const last = values.length - 1;

  return (
    <div
      ref={(el) => {
        wrapRef.current = el;
        revealRef.current = el;
      }}
      className="relative"
      onMouseLeave={() => setHover(null)}
    >
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label={t("cards.cash.title")}>
          <defs>
            <linearGradient id="cash-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="var(--s1)" stopOpacity={0.22} />
              <stop offset="100%" stopColor="var(--s1)" stopOpacity={0} />
            </linearGradient>
            <clipPath id="cash-reveal">
              <rect
                x={0}
                y={0}
                height={height}
                width={width}
                style={{
                  transform: `scaleX(${shown ? 1 : 0})`,
                  transformOrigin: `${CHART_PAD.left}px 0`,
                  transition: `transform 1.4s ${EASE}`,
                }}
              />
            </clipPath>
          </defs>
          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={CHART_PAD.left} x2={width - CHART_PAD.right} y1={y(tick)} y2={y(tick)} stroke="var(--border)" />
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
          {months.map((m, i) => (
            <text
              key={i}
              x={x(i)}
              y={height - 6}
              textAnchor="middle"
              className={cn("fill-muted-foreground text-[11px]", {
                "max-sm:hidden": months.length > 8 && i % 2 === 1,
              })}
            >
              {f.monthShort(m.month)}
            </text>
          ))}
          <g clipPath="url(#cash-reveal)">
            <path d={area} fill="url(#cash-fill)" />
            <path
              d={line}
              fill="none"
              stroke="var(--s1)"
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            <circle cx={x(last)} cy={y(values[last]!)} r={4} fill="var(--s1)" stroke="var(--card)" strokeWidth={2} />
          </g>
          <text
            x={x(last) - 8}
            y={y(values[last]!) - 12}
            textAnchor="end"
            className="fill-foreground text-xs font-semibold"
            style={{ opacity: shown ? 1 : 0, transition: "opacity 0.4s 1.2s" }}
          >
            {f.compactEuros(values[last]!)}
          </text>
          {hover !== null && (
            <g pointerEvents="none">
              <line x1={x(hover)} x2={x(hover)} y1={CHART_PAD.top} y2={CHART_PAD.top + ih} stroke="var(--zero)" />
              <circle
                cx={x(hover)}
                cy={y(values[hover]!)}
                r={5}
                fill="var(--s1)"
                stroke="var(--card)"
                strokeWidth={2}
              />
            </g>
          )}
          {months.map((_, i) => (
            <rect
              key={i}
              x={x(i) - iw / (months.length - 1 || 1) / 2}
              y={CHART_PAD.top}
              width={iw / (months.length - 1 || 1)}
              height={ih}
              fill="transparent"
              onMouseEnter={() => setHover(i)}
            />
          ))}
        </svg>
      )}
      {hover !== null && (
        <ChartTooltip
          x={x(hover)}
          y={y(values[hover]!)}
          containerWidth={width}
          title={f.monthLong(months[hover]!.month)}
          rows={[{ label: t("kpi.cash"), value: f.euros(values[hover]!), color: "var(--s1)" }]}
        />
      )}
      <SrTable
        caption={t("cards.cash.title")}
        head={[t("charts.month"), t("kpi.cash")]}
        rows={months.map((m) => [f.monthLong(m.month), f.euros(m.cash)])}
      />
    </div>
  );
}
