"use client";

import { Check, type LucideIcon } from "lucide-react";
import type * as React from "react";

import { cn } from "../lib/utils";

/** Une carte de `ChoiceCards`. */
type ChoiceCardOption<T extends string> = {
  value: T;
  title: string;
  description?: React.ReactNode;
  /** Aperçu dessiné au-dessus du texte (disposition, densité…). */
  sketch?: React.ReactNode;
  /** Icône dans une vignette, à la place du rond de sélection. */
  icon?: LucideIcon;
  disabled?: boolean;
};

/**
 * Choix exclusif en cartes (groupe de boutons radio) : titre, description, aperçu ou icône facultatifs. Deux colonnes
 * à partir de `sm` ; `className` pour changer la grille (`sm:grid-cols-1 gap-2` pour une liste).
 */
export function ChoiceCards<T extends string>({
  label,
  value,
  onChange,
  options,
  disabled,
  className,
}: {
  /** Nom accessible du groupe. */
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: ChoiceCardOption<T>[];
  disabled?: boolean;
  className?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cn("grid gap-3 sm:grid-cols-2", className)}>
      {options.map((o) => {
        const on = o.value === value;
        const Icon = o.icon;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={disabled || o.disabled}
            onClick={() => onChange(o.value)}
            className={cn("grid gap-3 rounded-xl border p-3 text-left transition-colors disabled:opacity-60", {
              "border-primary bg-primary/5 ring-primary/30 ring-2": on,
              "hover:border-foreground/25": !on,
            })}
          >
            {o.sketch}
            <span className={cn("flex items-start", { "gap-3": Icon, "gap-2": !Icon })}>
              {Icon ? (
                <span className="bg-muted grid size-9 shrink-0 place-items-center rounded-lg">
                  <Icon className="size-4" />
                </span>
              ) : (
                <span
                  className={cn(
                    "mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border",
                    on && "bg-primary border-primary text-primary-foreground",
                  )}
                >
                  {on && <Check className="size-3" />}
                </span>
              )}
              <span className="grid gap-0.5">
                <span className="text-sm font-medium">{o.title}</span>
                {o.description && <span className="text-muted-foreground text-xs">{o.description}</span>}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
