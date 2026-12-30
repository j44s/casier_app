"use client";

import { GripVertical, Plus, X } from "lucide-react";

import { Button } from "@casier/ui/components/button";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { useWidgetInfo } from "./widgets";

/** Type des données glissées depuis le catalogue (identifiant du widget). */
export const WIDGET_DRAG_TYPE = "application/x-casier-widget";

/**
 * Catalogue « Ajouter un widget » du réglage de l'accueil, en panneau latéral comme l'aperçu de la découpe d'un PDF :
 * à droite du plan de travail en grand écran, par-dessus sur petit écran. Chaque widget s'ajoute par son bouton (en
 * bas de la grille) ou en le glissant à l'endroit voulu de la grille (grand écran).
 */
export function WidgetCatalog({
  id,
  widgets,
  onAdd,
  onDragStart,
  onDragEnd,
  onClose,
}: {
  id: string;
  widgets: readonly string[];
  onAdd: (id: string) => void;
  onDragStart: (id: string) => void;
  onDragEnd: () => void;
  onClose: () => void;
}) {
  const { t } = useTranslation(["accueil", "common"]);
  const { name, description, icon } = useWidgetInfo();
  return (
    <aside
      id={id}
      aria-labelledby={`${id}-title`}
      className="animate-in fade-in-0 slide-in-from-right-6 absolute inset-3 z-30 flex flex-col overflow-hidden rounded-2xl bg-zinc-900 text-white shadow-2xl ring-1 shadow-black/40 ring-white/10 [animation-duration:200ms] lg:static lg:inset-auto lg:my-6 lg:mr-6 lg:w-[min(360px,35%)] lg:shrink-0 lg:bg-zinc-900/95"
    >
      <div className="flex items-start gap-2 border-b border-white/10 px-4 py-3">
        <div className="min-w-0 flex-1">
          <h2 id={`${id}-title`} className="font-medium">
            {t("settings.catalogTitle")}
          </h2>
          <p className="text-xs text-white/50">{t("settings.catalogHint")}</p>
        </div>
        <button
          type="button"
          aria-label={t("settings.closeCatalog")}
          onClick={onClose}
          className="grid size-8 place-items-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
        >
          <X className="size-4" />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3">
        {widgets.length === 0 ? (
          <p className="p-3 text-center text-sm text-white/60">{t("settings.catalogEmpty")}</p>
        ) : (
          <ul className="grid gap-2">
            {widgets.map((widget) => {
              const Icon = icon(widget);
              return (
                <li
                  key={widget}
                  draggable
                  onDragStart={(e) => {
                    // Firefox ne lance le glisser qu'avec une donnée ; la grille lit l'identifiant via `onDragStart`.
                    e.dataTransfer.setData(WIDGET_DRAG_TYPE, widget);
                    e.dataTransfer.effectAllowed = "copy";
                    onDragStart(widget);
                  }}
                  onDragEnd={onDragEnd}
                  className={cn(
                    "group flex items-start gap-2 rounded-xl bg-white/[0.04] p-3 ring-1 ring-white/10 transition",
                    "hover:bg-white/[0.07] lg:cursor-grab lg:active:cursor-grabbing",
                  )}
                >
                  <GripVertical
                    className="mt-2 hidden size-4 shrink-0 text-white/30 group-hover:text-white/60 lg:block"
                    aria-hidden="true"
                  />
                  <span className="bg-primary/15 text-primary grid size-9 shrink-0 place-items-center rounded-lg">
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{name(widget)}</p>
                    <p className="text-xs text-white/60">{description(widget)}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="text-white/80 ring-1 ring-white/15 hover:bg-white/10 hover:text-white"
                    onClick={() => onAdd(widget)}
                    aria-label={t("settings.addNamed", { name: name(widget) })}
                    title={t("settings.add")}
                  >
                    <Plus />
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
}
