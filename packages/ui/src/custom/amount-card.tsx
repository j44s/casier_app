"use client";

import type { LucideIcon } from "lucide-react";

import { Tooltip, TooltipContent, TooltipTrigger } from "../components/tooltip";
import { cn } from "../lib/utils";
import { type CardAction, CardFrame } from "./card-frame";

/** Teintes de la carte : pastille de l'icône et montant. */
const TONES = {
  sky: { badge: "bg-sky-600/15 text-sky-600 dark:text-sky-400", amount: "text-sky-700 dark:text-sky-300" },
  red: { badge: "bg-red-600/15 text-red-600 dark:text-red-400", amount: "text-red-700 dark:text-red-300" },
  emerald: { badge: "bg-emerald-600/15 text-emerald-600 dark:text-emerald-400", amount: "text-foreground" },
} as const;

/**
 * Carte d'un montant (accueil : comptes bancaires, achats, ventes) : icône, libellé, montant mis en forme, légende.
 * S'adapte à sa propre largeur (`@container`) : en `compact` étroit (< 20 rem), empile libellé et montant sur deux
 * lignes ; si `compactAmount` est fourni, bascule vers le format abrégé sur les très petites cases (montant exact en
 * infobulle). Lien (`href`, `link`) ou bouton (`onClick`) selon son action (`CardAction`).
 */
export function AmountCard({
  icon: Icon,
  tone,
  label,
  amount,
  compactAmount,
  caption,
  compact = false,
  ...action
}: CardAction & {
  icon: LucideIcon;
  tone: keyof typeof TONES;
  label: string;
  amount: string;
  /** Version abrégée affichée uniquement sur les cases très étroites (ex. « 12,4 k€ »). */
  compactAmount?: string;
  caption: string;
  compact?: boolean;
}) {
  if (compact)
    return (
      <CardFrame
        {...action}
        label={label}
        className="bg-card @container flex h-full items-center gap-3 overflow-hidden rounded-xl border px-4 py-3 transition-colors"
      >
        <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg", TONES[tone].badge)}>
          <Icon className="size-4" />
        </span>
        <div className="grid min-w-0 flex-1 gap-0.5 @[20rem]:flex @[20rem]:items-center @[20rem]:gap-3">
          <p className="min-w-0 truncate text-xs font-medium @[20rem]:flex-1 @[20rem]:text-sm @[20rem]:font-semibold">
            {label}
          </p>
          <p
            className={cn(
              "shrink-0 text-base leading-tight font-bold tracking-tight whitespace-nowrap tabular-nums @[20rem]:text-lg",
              TONES[tone].amount,
            )}
          >
            <AmountValue amount={amount} compactAmount={compactAmount} threshold="@[15rem]" />
          </p>
        </div>
      </CardFrame>
    );
  return (
    <CardFrame
      {...action}
      label={label}
      className="bg-card @container block h-full overflow-hidden rounded-xl border p-5 transition-colors"
    >
      <div className="flex items-center gap-3">
        <span className={cn("grid size-11 shrink-0 place-items-center rounded-lg", TONES[tone].badge)}>
          <Icon className="size-5" />
        </span>
        <p className="min-w-0 truncate font-semibold">{label}</p>
      </div>
      <p
        className={cn(
          "mt-5 text-center text-xl font-bold tracking-tight whitespace-nowrap tabular-nums @[14rem]:text-2xl @[20rem]:text-3xl",
          TONES[tone].amount,
        )}
      >
        <AmountValue amount={amount} compactAmount={compactAmount} threshold="@[12rem]" />
      </p>
      <p className="text-muted-foreground mt-1 truncate text-center text-sm">{caption}</p>
    </CardFrame>
  );
}

/** Affiche le montant abrégé (avec infobulle du montant exact) sous le seuil de conteneur, sinon le montant exact. */
function AmountValue({
  amount,
  compactAmount,
  threshold,
}: {
  amount: string;
  compactAmount?: string;
  threshold: "@[12rem]" | "@[15rem]";
}) {
  if (!compactAmount) return amount;
  return (
    <>
      <Tooltip>
        <TooltipTrigger
          render={
            <span
              className={cn("decoration-current/40 underline decoration-dotted underline-offset-4", {
                "@[12rem]:hidden": threshold === "@[12rem]",
                "@[15rem]:hidden": threshold !== "@[12rem]",
              })}
            />
          }
        >
          {compactAmount}
        </TooltipTrigger>
        <TooltipContent>
          <span className="tabular-nums">{amount}</span>
        </TooltipContent>
      </Tooltip>
      <span
        className={cn({
          "hidden @[12rem]:inline": threshold === "@[12rem]",
          "hidden @[15rem]:inline": threshold !== "@[12rem]",
        })}
      >
        {amount}
      </span>
    </>
  );
}
