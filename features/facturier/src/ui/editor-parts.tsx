"use client";

import { Check, CircleDashed } from "lucide-react";
import type * as React from "react";

import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import type {} from "../i18n/messages";

/*
 * Briques visuelles de l'éditeur, « à la Notion » : sections sans cadre, propriétés libellé / valeur, champs sans
 * bordure tant qu'on ne les survole pas, dépliage animé.
 */

/** Champ sans cadre (cadre au survol et au focus) : à ajouter aux classes d'un `Input`, d'un `SelectTrigger`… */
export const GHOST_FIELD =
  "border-transparent bg-transparent shadow-none hover:border-input hover:bg-muted/40 focus-visible:bg-background dark:bg-transparent dark:hover:bg-input/30 aria-invalid:border-destructive";

/** Section du document : titre léger, pastille d'état, actions qui apparaissent au survol. */
export function DocSection({
  id,
  title,
  complete,
  showStatus,
  action,
  children,
}: {
  id: string;
  title: string;
  complete: boolean;
  /** Après une tentative de génération : « À compléter » est mis en avant. */
  showStatus?: boolean;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { t } = useTranslation(["facturier"]);
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="group/section grid scroll-mt-24 grid-cols-[minmax(0,1fr)] content-start gap-3"
    >
      <div className="flex min-h-8 items-center gap-2">
        <h2 id={`${id}-title`} className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
          {title}
        </h2>
        {!complete && showStatus && (
          <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-400">
            {t("editor.toComplete")}
          </span>
        )}
        <div className="ml-auto opacity-100 transition-opacity focus-within:opacity-100 md:opacity-0 md:group-hover/section:opacity-100">
          {action}
        </div>
      </div>
      {children}
    </section>
  );
}

/** Propriété de l'en-tête : libellé à gauche, valeur (souvent un champ sans cadre) à droite. */
export function Property({
  icon: Icon,
  label,
  htmlFor,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-9 grid-cols-[minmax(0,9rem)_minmax(0,1fr)] items-center gap-2 sm:grid-cols-[11rem_minmax(0,1fr)]">
      <label htmlFor={htmlFor} className="text-muted-foreground flex items-center gap-2 text-sm">
        <Icon className="size-4 shrink-0" />
        <span className="truncate">{label}</span>
      </label>
      <div className="min-w-0 text-sm">{children}</div>
    </div>
  );
}

/**
 * Contenu qui se déplie en douceur (hauteur animée, sans mesure en JavaScript). Le contenu est rogné pendant
 * l'animation : 4 px de marge intérieure (compensés par une marge négative) laissent la place aux anneaux de focus et
 * d'erreur des champs, sinon coupés à gauche, à droite, en haut et en bas.
 */
export function Collapse({ open, children }: { open: boolean; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        "grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none",
        { "grid-rows-[1fr] opacity-100": open, "grid-rows-[0fr] opacity-0": !open },
      )}
      inert={!open}
    >
      <div className="-m-1 min-h-0 overflow-hidden p-1">{children}</div>
    </div>
  );
}

/** Coche d'une section du sommaire. */
export function SectionCheck({ complete }: { complete: boolean }) {
  return complete ? (
    <span className="grid size-4 place-items-center rounded-full bg-emerald-500 text-white">
      <Check className="size-3" strokeWidth={3} />
    </span>
  ) : (
    <CircleDashed className="text-muted-foreground size-4" />
  );
}
