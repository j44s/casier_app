"use client";

import type { LucideIcon } from "lucide-react";
import type * as React from "react";

import { Switch } from "../components/switch";
import { cn } from "../lib/utils";

/**
 * Interrupteur avec libellé (et description facultative) ; toute la ligne est cliquable. `side` : interrupteur avant
 * le texte (`start`, par défaut) ou au bout de la ligne (`end`). `icon` : vignette devant le texte. `className` pour
 * encadrer la ligne (bordure, fond) ou la limiter à son contenu (`w-fit`).
 */
export function SwitchField({
  label,
  description,
  checked,
  onCheckedChange,
  disabled,
  side = "start",
  icon: Icon,
  className,
}: {
  label: React.ReactNode;
  description?: React.ReactNode;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  side?: "start" | "end";
  icon?: LucideIcon;
  className?: string;
}) {
  const top = Boolean(description) && !Icon;
  const control = (
    <Switch
      checked={checked}
      onCheckedChange={(on) => onCheckedChange(on)}
      disabled={disabled}
      className={cn(top && side === "start" && "mt-0.5")}
    />
  );
  return (
    <label
      className={cn(
        "flex cursor-pointer gap-3 text-sm",
        { "items-start": top, "items-center": !top },
        side === "end" && "gap-4",
        disabled && "cursor-default opacity-70",
        className,
      )}
    >
      {side === "start" && control}
      {Icon && (
        <span className="bg-muted grid size-9 shrink-0 place-items-center rounded-lg">
          <Icon className="text-muted-foreground size-4" />
        </span>
      )}
      <span className={cn("grid gap-0.5", side === "end" && "min-w-0 flex-1")}>
        <span className="font-medium">{label}</span>
        {description && <span className="text-muted-foreground text-xs">{description}</span>}
      </span>
      {side === "end" && control}
    </label>
  );
}
