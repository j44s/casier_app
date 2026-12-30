import { Check } from "lucide-react";
import type * as React from "react";

import { useLocale } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { formatDay } from "../domain/openings";

/** `formatDay` dans la langue de l'interface. */
export function useFormatDay() {
  const locale = useLocale();
  return (d: string) => formatDay(d, locale);
}

/** Frise d'étapes horizontale : étapes franchies cochées, étape courante mise en avant. */
export function Steps({ steps }: { steps: { label: string; done: boolean; detail?: string }[] }) {
  const current = steps.findIndex((s) => !s.done);
  return (
    <ol className="grid gap-2" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
      {steps.map((s, i) => (
        <li key={s.label} className="grid gap-2" aria-current={i === current ? "step" : undefined}>
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "grid size-6 shrink-0 place-items-center rounded-full border text-[11px] font-semibold",
                s.done && "border-emerald-500 bg-emerald-500 text-white",
                i === current && "border-primary text-primary ring-primary/15 ring-4",
                !s.done && i !== current && "text-muted-foreground",
              )}
            >
              {s.done ? <Check className="size-3.5" /> : i + 1}
            </span>
            {i < steps.length - 1 && (
              <span className={cn("h-0.5 flex-1 rounded-full", { "bg-emerald-500": s.done, "bg-border": !s.done })} />
            )}
          </div>
          <div className="grid gap-0.5 pr-2">
            <span
              className={cn("text-xs leading-tight font-medium", !s.done && i !== current && "text-muted-foreground")}
            >
              {s.label}
            </span>
            {s.detail && <span className="text-muted-foreground text-[11px] leading-tight">{s.detail}</span>}
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Bloc titré à l'intérieur d'un panneau latéral. */
export function SheetSection({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="grid gap-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}
