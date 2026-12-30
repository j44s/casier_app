"use client";

import { cn } from "../lib/utils";

/**
 * Filtre par état d'une liste (« Tous », « En cours », « Accepté »…) : boutons à choix unique, avec un compteur
 * facultatif. Le bouton choisi est `aria-pressed`.
 */
export function StateFilter<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: {
  /** Nom du groupe pour les lecteurs d'écran. */
  label: string;
  options: readonly { value: T; label: string; count?: number }[];
  value: T | null;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={cn("flex flex-wrap items-center gap-1.5", className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-sm transition-colors",
              "focus-visible:ring-ring/50 outline-none focus-visible:ring-[3px]",
              {
                "border-primary/40 bg-primary/10 text-foreground font-medium": active,
                "text-muted-foreground hover:text-foreground hover:bg-muted": !active,
              },
            )}
          >
            {o.label}
            {o.count ? (
              <span className="bg-primary/15 text-primary rounded-full px-1.5 text-[11px] leading-5 font-semibold tabular-nums">
                {o.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
