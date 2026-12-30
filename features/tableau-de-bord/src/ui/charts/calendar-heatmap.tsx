"use client";

import { useState } from "react";

import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { ChartTooltip, EASE, useReveal } from "../chart-kit";
import { useFormats } from "../use-formats";

const LEVELS = ["var(--seq-1)", "var(--seq-2)", "var(--seq-3)", "var(--seq-4)", "var(--seq-5)"];
const levelOf = (n: number) => (n <= 0 ? -1 : n <= 1 ? 0 : n <= 2 ? 1 : n <= 4 ? 2 : n <= 6 ? 3 : 4);
/** Jours étiquetés (0 = lundi) : lundi, mercredi, vendredi. */
const WEEKDAYS = [0, 2, 4];

type CalendarHeatmapProps = {
  days: { day: string; count: number }[];
};

/** Calendrier (carte de chaleur) : pièces déposées par jour. */
export function CalendarHeatmap({ days }: CalendarHeatmapProps) {
  const { t } = useTranslation(["tableau-de-bord", "common"]);
  const f = useFormats();
  const [ref, shown] = useReveal<HTMLDivElement>();
  const [hover, setHover] = useState<{ i: number; x: number; y: number } | null>(null);
  const weeks = Math.ceil(days.length / 7);
  const total = days.reduce((s, d) => s + Math.max(0, d.count), 0);
  const date = (iso: string) => new Date(`${iso}T12:00:00`);
  const monthLabels: { week: number; label: string }[] = [];
  for (let w = 0; w < weeks; w++) {
    const d = date(days[w * 7]!.day);
    const prev = w > 0 ? date(days[(w - 1) * 7]!.day) : null;
    if (prev && prev.getMonth() === d.getMonth()) continue;
    const last = monthLabels[monthLabels.length - 1];
    if (last && w - last.week < 3) monthLabels.pop();
    monthLabels.push({ week: w, label: f.dayMonthShort(days[w * 7]!.day) });
  }
  return (
    <div ref={ref} className="relative grid gap-3" onMouseLeave={() => setHover(null)}>
      <div className="overflow-x-auto pb-1">
        <div
          className="grid min-w-[520px] gap-[3px]"
          style={{ gridTemplateColumns: `2rem repeat(${weeks}, minmax(0, 1fr))`, gridTemplateRows: "1rem" }}
          role="img"
          aria-label={t("charts.uploads.label", { count: total, weeks })}
        >
          {monthLabels.map((m) => (
            <span
              key={m.week}
              className="text-muted-foreground row-start-1 text-[10px] whitespace-nowrap"
              style={{ gridColumn: `${m.week + 2} / span 3` }}
            >
              {m.label}
            </span>
          ))}
          {WEEKDAYS.map((i) => (
            <span
              key={i}
              className="text-muted-foreground col-start-1 flex items-center text-[10px] leading-none"
              style={{ gridRow: i + 2 }}
            >
              {f.weekdayShort(i)}
            </span>
          ))}
          {days.map((d, i) => {
            const level = levelOf(d.count);
            const week = Math.floor(i / 7);
            return (
              <span
                key={d.day}
                onMouseEnter={(e) => {
                  if (d.count < 0) return;
                  const box = e.currentTarget.getBoundingClientRect();
                  const parent = e.currentTarget.closest(".relative")!.getBoundingClientRect();
                  setHover({ i, x: box.right - parent.left, y: box.top - parent.top + box.height / 2 });
                }}
                className={cn("aspect-square w-full rounded-[3px]", {
                  "bg-transparent": d.count < 0,
                  "bg-muted": d.count >= 0 && level < 0,
                  "ring-foreground ring-1": hover?.i === i,
                })}
                style={{
                  gridColumn: week + 2,
                  gridRow: (i % 7) + 2,
                  ...(level >= 0 ? { background: LEVELS[level] } : {}),
                  opacity: shown ? 1 : 0,
                  transform: shown ? "scale(1)" : "scale(0.4)",
                  transition: `opacity 0.4s ${week * 18}ms, transform 0.5s ${EASE} ${week * 18}ms`,
                }}
              />
            );
          })}
        </div>
      </div>
      <div className="text-muted-foreground flex flex-wrap items-center justify-between gap-2 text-xs">
        <span>{t("charts.uploads.total", { count: total, weeks })}</span>
        <span className="flex items-center gap-1">
          {t("charts.uploads.less")}
          <span className="bg-muted size-3 rounded-[3px]" />
          {LEVELS.map((c) => (
            <span key={c} className="size-3 rounded-[3px]" style={{ background: c }} />
          ))}
          {t("charts.uploads.more")}
        </span>
      </div>
      {hover && (
        <ChartTooltip
          x={hover.x}
          y={hover.y}
          containerWidth={9999}
          title={f.dayLong(days[hover.i]!.day)}
          rows={[
            {
              label: t("charts.uploads.count"),
              value: String(days[hover.i]!.count),
              color: levelOf(days[hover.i]!.count) >= 0 ? LEVELS[levelOf(days[hover.i]!.count)] : undefined,
            },
          ]}
        />
      )}
    </div>
  );
}
