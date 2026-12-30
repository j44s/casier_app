"use client";

import type { LucideIcon } from "lucide-react";

import { type CardAction, CardFrame } from "./card-frame";

/**
 * Carte d'un compteur (accueil : documents à classer, factures à approuver…) : icône, nombre, libellé. Lien
 * (`href`, `link`) ou bouton (`onClick`) selon son action (`CardAction`). `count` à `null` : squelette pendant le
 * chargement.
 */
export function CountCard({
  icon: Icon,
  count,
  label,
  ...action
}: CardAction & {
  icon: LucideIcon;
  count: number | null;
  label: string;
}) {
  const body = (
    <>
      <div className="flex items-start justify-between">
        <span className="grid size-11 place-items-center rounded-lg bg-amber-700/15 text-amber-700 dark:text-amber-400">
          <Icon className="size-5" />
        </span>
        <span className="text-3xl font-bold tabular-nums">
          {count ?? <span className="bg-muted inline-block h-8 w-6 animate-pulse rounded" />}
        </span>
      </div>
      <p className="mt-5 font-medium">{label}</p>
    </>
  );
  return (
    <CardFrame {...action} label={label} className="bg-card block h-full rounded-xl border p-5 transition-colors">
      {body}
    </CardFrame>
  );
}
