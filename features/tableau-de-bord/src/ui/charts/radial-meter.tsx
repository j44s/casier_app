"use client";

import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { CountUp, EASE, useReveal } from "../chart-kit";

type RadialMeterProps = {
  value: number;
  label: string;
};

/** Jauge circulaire : avancement de la tenue comptable. */
export function RadialMeter({ value, label }: RadialMeterProps) {
  const { t } = useTranslation(["tableau-de-bord", "common"]);
  const [ref, shown] = useReveal<HTMLDivElement>();
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <div ref={ref} className="flex items-center gap-5">
      <div className="relative size-36 shrink-0">
        <svg
          viewBox="0 0 128 128"
          className="size-full -rotate-90"
          role="img"
          aria-label={t("charts.meter", { label, value })}
        >
          <circle cx={64} cy={64} r={r} fill="none" stroke="var(--muted)" strokeWidth={10} />
          <circle
            cx={64}
            cy={64}
            r={r}
            fill="none"
            stroke="var(--s1)"
            strokeWidth={10}
            strokeLinecap="round"
            strokeDasharray={c}
            style={{
              strokeDashoffset: shown ? c * (1 - value / 100) : c,
              transition: `stroke-dashoffset 1.4s ${EASE}`,
            }}
          />
        </svg>
        <span className="absolute inset-0 grid place-content-center text-center">
          <span className="text-3xl font-semibold">
            <CountUp value={value} format={(n) => `${n}`} start={shown} duration={1400} />
            <span className="text-muted-foreground text-base">{t("charts.percentSign")}</span>
          </span>
        </span>
      </div>
      <p className="text-muted-foreground text-sm">{label}</p>
    </div>
  );
}
