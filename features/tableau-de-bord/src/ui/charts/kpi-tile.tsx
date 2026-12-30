"use client";

import { ArrowDownRight, ArrowUpRight } from "lucide-react";

import { Card } from "@casier/ui/components/card";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { CountUp, EASE, useReveal } from "../chart-kit";
import { useFormats } from "../use-formats";

type KpiTileProps = {
  label: string;
  value: number;
  previous: number;
  spark: number[];
  upIsGood?: boolean;
  hint: string;
};

/** Indicateur : valeur qui défile, variation sur la période précédente, courbe miniature. */
export function KpiTile({ label, value, previous, spark, upIsGood = true, hint }: KpiTileProps) {
  const { t } = useTranslation(["tableau-de-bord", "common"]);
  const f = useFormats();
  const [ref, shown] = useReveal<HTMLDivElement>();
  const delta = previous ? Math.round(((value - previous) / Math.abs(previous)) * 100) : 0;
  const good = delta === 0 || delta > 0 === upIsGood;
  const min = Math.min(...spark);
  const max = Math.max(...spark);
  const pts = spark.map((v, i) => [(i / (spark.length - 1)) * 100, 30 - ((v - min) / (max - min || 1)) * 26 - 2]);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join("");
  return (
    <Card ref={ref} className="gap-2 px-5 py-4">
      <p className="text-muted-foreground text-sm">{label}</p>
      <p className="text-2xl font-semibold">
        <CountUp value={value} format={f.euros} start={shown} />
      </p>
      <div className="flex items-end justify-between gap-3">
        <p className="text-muted-foreground flex min-w-0 items-center gap-1.5 text-xs">
          <span
            className="inline-flex shrink-0 items-center font-medium whitespace-nowrap"
            style={{ color: good ? "var(--good)" : "var(--bad)" }}
          >
            {delta >= 0 ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
            {t("charts.percent", { value: `${delta > 0 ? "+" : ""}${delta}` })}
          </span>
          <span className="truncate">{hint}</span>
        </p>
        <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="h-8 w-20 shrink-0 overflow-visible" aria-hidden>
          <path
            d={line}
            fill="none"
            stroke="var(--s1)"
            strokeWidth={2}
            vectorEffect="non-scaling-stroke"
            strokeLinejoin="round"
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray={1}
            style={{ strokeDashoffset: shown ? 0 : 1, transition: `stroke-dashoffset 1.2s ${EASE} 0.2s` }}
          />
        </svg>
      </div>
    </Card>
  );
}
