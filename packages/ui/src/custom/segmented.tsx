"use client";

import type * as React from "react";

import { cn } from "../lib/utils";

const VARIANTS = {
  /** Fond gris, boutons aérés (réglages, formulaires). */
  default: {
    group: "bg-muted rounded-lg p-1",
    item: "rounded-md px-3 py-1 text-sm",
  },
  /** Même hauteur et bordure que les champs de recherche et filtres d'une barre d'outils. */
  field: {
    group: "bg-muted/60 h-9 items-center rounded-md border p-0.5",
    item: "h-full rounded px-3 text-sm font-medium",
  },
  /** Minuscule, dans une ligne de tableau. */
  xs: {
    group: "bg-muted rounded-md p-0.5",
    item: "h-5 rounded px-1.5 text-xs",
  },
} as const;

/** Choix exclusif en boutons segmentés (groupe de boutons radio). `label` : nom accessible du groupe. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  variant = "default",
  className,
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: React.ReactNode }[];
  onChange: (value: T) => void;
  variant?: keyof typeof VARIANTS;
  className?: string;
}) {
  const v = VARIANTS[variant];
  return (
    <span role="radiogroup" aria-label={label} className={cn("inline-flex w-fit", v.group, className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(v.item, "transition-colors", {
            "bg-background text-foreground font-medium shadow-sm": value === o.value,
            "text-muted-foreground hover:text-foreground": value !== o.value,
          })}
        >
          {o.label}
        </button>
      ))}
    </span>
  );
}
