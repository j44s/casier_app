import type { LucideIcon } from "lucide-react";
import type * as React from "react";

import { cn } from "../lib/utils";

const TONES = {
  neutral: "bg-muted text-muted-foreground",
  info: "bg-sky-500/15 text-sky-700 dark:text-sky-400",
  warning: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  success: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
  danger: "bg-rose-500/15 text-rose-700 dark:text-rose-400",
  primary: "bg-primary/10 text-primary",
} as const;

/** Ton d'un état : neutre (brouillon), info (en cours), attention (à traiter), succès, échec, mise en avant. */
export type StatusTone = keyof typeof TONES;

/**
 * Pastille d'état (devis accepté, facture à encaisser…). `dot` ajoute un point de la couleur du texte, `icon` une
 * icône devant le libellé (l'un ou l'autre).
 */
export function StatusBadge({
  tone,
  dot,
  icon: Icon,
  children,
  className,
}: {
  tone: StatusTone;
  dot?: boolean;
  icon?: LucideIcon;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        { "gap-1.5": dot, "gap-1": !dot },
        TONES[tone],
        className,
      )}
    >
      {dot && <span className="size-1.5 shrink-0 rounded-full bg-current" aria-hidden />}
      {Icon && <Icon className="size-3.5 shrink-0" aria-hidden />}
      {children}
    </span>
  );
}
