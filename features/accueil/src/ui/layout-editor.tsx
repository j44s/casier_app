"use client";

import "react-grid-layout/css/styles.css";

import { Check, EyeOff, GripHorizontal, Lock, Monitor, Plus, RotateCcw, Undo2 } from "lucide-react";
import type * as React from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import ReactGridLayout, {
  type Layout,
  type ResizeHandleAxis,
  useContainerWidth,
  verticalCompactor,
} from "react-grid-layout";
import { toast } from "sonner";

import { Button } from "@casier/ui/components/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@casier/ui/components/select";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { useHomeLayout } from "../application/use-home-layout";
import {
  applyPlacements,
  type Columns,
  COLUMNS,
  firstVisitLayout,
  GRID,
  type HomeLayout,
  hideWidget,
  isDefaultLayout,
  maxSizeIn,
  nudgeWidget,
  placeWidget,
  showWidget,
  minSizeIn,
} from "../domain/layout";
import { useScreenColumns } from "./use-screen-columns";
import { WIDGET_DRAG_TYPE, WidgetCatalog } from "./widget-catalog";
import { AutoHeightMeasure, gridOf, isWidgetAutoHeight, useWidgetInfo, WidgetView } from "./widgets";

/** Réglages de react-grid-layout pour ce nombre de colonnes. */
const gridConfig = (cols: Columns) =>
  ({
    cols,
    rowHeight: GRID.rowHeight,
    // Pas d'écart vertical : il est pris en bas de chaque case (voir GRID).
    margin: [GRID.gap, 0],
    containerPadding: [0, 0],
  }) as const;

/** Largeur du plan de travail pour régler une taille d'écran plus petite que la fenêtre (aperçu à l'échelle). */
const PREVIEW_WIDTH: Record<Columns, string | undefined> = { 12: undefined, 9: "64rem", 6: "44rem", 4: "24rem" };

/** Poignées de redimensionnement : les quatre bords (un seul sens) et les quatre coins (les deux sens). */
const RESIZE_HANDLES: ResizeHandleAxis[] = ["n", "s", "e", "w", "ne", "nw", "se", "sw"];
const HORIZONTAL_HANDLES: ResizeHandleAxis[] = ["e", "w"];

/**
 * Réglage de la disposition de l'accueil, façon écran d'accueil Android : les vrais widgets sur le plan de travail,
 * qu'on déplace en les saisissant et qu'on redimensionne par les bords ou les coins, sans descendre sous leur taille
 * minimale. Une disposition par taille d'écran (12, 9, 6 ou 4 colonnes), choisie en haut ; celle de cet écran par
 * défaut. Au
 * clavier, depuis la barre d'un bloc : flèches pour le déplacer, Maj + flèches pour le redimensionner, Suppr pour le
 * retirer. Le catalogue (bouton « Ajouter un widget ») s'ouvre en panneau latéral : ajout par bouton ou en glissant le
 * widget sur la grille. Les changements forment un brouillon : « Enregistrer » les valide, « Annuler les modifications » revient à
 * la disposition enregistrée (quitter la page avec des changements non enregistrés demande confirmation).
 */
export function LayoutEditor() {
  const { t } = useTranslation(["accueil", "common"]);
  const { layoutFor, hasOwn, save } = useHomeLayout();
  /** Taille d'écran réglée : celle de cet écran, sauf si une autre est choisie. */
  const screenCols = useScreenColumns();
  const [picked, setPicked] = useState<Columns | null>(null);
  const cols = picked ?? screenCols;
  const grid = gridOf(cols);
  /** Brouillons en cours, par taille d'écran ; absent : aucune modification, on affiche la disposition enregistrée. */
  const [drafts, setDrafts] = useState<Partial<Record<Columns, HomeLayout>>>({});
  const saved = layoutFor(grid);
  const layout = drafts[cols] ?? saved;
  const changed = COLUMNS.filter(
    (c) => drafts[c] && JSON.stringify(drafts[c]) !== JSON.stringify(layoutFor(gridOf(c))),
  );
  const dirty = changed.length > 0;
  const setDraft = (next: HomeLayout) => setDrafts((d) => ({ ...d, [cols]: next }));
  const { name, icon, available } = useWidgetInfo();
  const { width, containerRef, mounted } = useContainerWidth({ measureBeforeMount: true });
  /** Dernière action au clavier, lue par les lecteurs d'écran. */
  const [announce, setAnnounce] = useState("");
  /** Panneau du catalogue ouvert ; ouvert d'emblée par `/reglages-accueil?ajouter` (lien de l'accueil vide). */
  const [catalogOpen, setCatalogOpen] = useState(false);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("ajouter")) setCatalogOpen(true);
  }, []);
  /** Widget glissé depuis le catalogue (lu par la grille pendant le survol et au dépôt). */
  const dragged = useRef<string | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const endDrag = () => {
    dragged.current = null;
    setDragging(null);
  };

  /** Modifie le brouillon (rien n'est enregistré avant « Enregistrer ») et l'annonce aux lecteurs d'écran. */
  const change = (next: HomeLayout, message: string) => {
    setDraft(next);
    setAnnounce(message);
  };
  const commit = () => {
    if (!dirty) return;
    save(Object.fromEntries(changed.map((c) => [c, drafts[c]!])));
    setDrafts({});
    toast.success(t("settings.saved"), { id: "home-layout" });
  };
  const discard = () => {
    setDrafts({});
    setAnnounce(t("settings.discarded"));
  };

  // Quitter la page (fermeture, rechargement) avec des changements non enregistrés : le navigateur demande confirmation.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const shown = layout.filter((p) => p.visible);
  // Catalogue : les widgets masqués que les droits permettent d'afficher.
  const catalog = layout
    .filter((p) => !p.visible && available(p.id))
    .sort((a, b) => name(a.id).localeCompare(name(b.id)));
  const [measuredRows, setMeasuredRows] = useState<Record<string, number>>({});
  const setWidgetRows = useCallback(
    (id: string, rows: number) => {
      const min = minSizeIn(grid, id).h;
      const max = maxSizeIn(grid, id).h;
      const clamped = max === undefined ? Math.max(min, rows) : Math.min(Math.max(min, rows), max);
      setMeasuredRows((prev) => (prev[id] === clamped ? prev : { ...prev, [id]: clamped }));
    },
    [grid],
  );
  const items: Layout = shown.map((p) => {
    const min = minSizeIn(grid, p.id);
    const max = maxSizeIn(grid, p.id);
    const auto = isWidgetAutoHeight(p.id);
    const autoH = auto ? measuredRows[p.id] : undefined;
    const h = autoH ?? p.h;
    return {
      i: p.id,
      x: p.x,
      y: p.y,
      w: p.w,
      h,
      minW: min.w,
      minH: autoH ?? min.h,
      maxW: max.w,
      ...(autoH !== undefined ? { maxH: autoH } : max.h !== undefined ? { maxH: max.h } : {}),
      ...(auto ? { resizeHandles: HORIZONTAL_HANDLES } : {}),
    };
  });
  // La grille tasse les blocs vers le haut : sa disposition fait foi (aussi après un déplacement au clavier),
  // sans marquer le brouillon modifié pour le simple ajustement automatique de hauteur d'un widget `autoHeight`.
  const sync = (placed: Layout) => {
    const next = applyPlacements(layout, placed, grid);
    const meaningful = next.some((p, i) => {
      const prev = layout[i]!;
      if (p.x !== prev.x || p.y !== prev.y || p.w !== prev.w) return true;
      return !isWidgetAutoHeight(p.id) && p.h !== prev.h;
    });
    if (meaningful) setDraft(next);
  };
  const onStop = (verb: "moved" | "resized") => (placed: Layout, _old: unknown, item: { i: string } | null) => {
    if (item) change(applyPlacements(layout, placed, grid), t(`settings.${verb}`, { name: name(item.i) }));
  };

  // Dépôt d'un widget du catalogue : la grille a fait la place, le widget prend la case visée à sa taille minimale.
  const onDrop = (placed: Layout, item: { x: number; y: number } | undefined) => {
    const id = dragged.current;
    endDrag();
    if (!id || !item) return;
    change(placeWidget(applyPlacements(layout, placed, grid), id, item, grid), t("settings.shown", { name: name(id) }));
  };
  const add = (id: string) => change(showWidget(layout, id), t("settings.shown", { name: name(id) }));

  const onKeyDown = (id: string) => (e: React.KeyboardEvent) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (step) {
      e.preventDefault();
      const [a, b] = step as [number, number];
      const delta = e.shiftKey ? { dw: a, dh: isWidgetAutoHeight(id) ? 0 : b } : { dx: a, dy: b };
      if (e.shiftKey && delta.dw === 0 && delta.dh === 0) return;
      change(
        nudgeWidget(layout, id, delta, grid),
        t(e.shiftKey ? "settings.resized" : "settings.moved", { name: name(id) }),
      );
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      change(hideWidget(layout, id), t("settings.hidden", { name: name(id) }));
    }
  };

  // Tailles d'écran proposées : nom et nombre de colonnes ; un point marque celle de l'écran utilisé.
  const screenOptions = COLUMNS.map((c) => ({
    value: String(c),
    label: `${t(`settings.screens.${c}`)} · ${t("settings.columns", { count: c })}`,
    current: c === screenCols,
  }));

  const footerButton = "text-white/80 ring-1 ring-white/15 hover:bg-white/10 hover:text-white disabled:opacity-30";

  return (
    // Même habillage que la découpe d'un document : plan de travail sombre pointillé, barre d'actions en pied.
    // Le plan de travail occupe exactement la hauteur restante de l'écran (marges du panneau 2 × 8 px, en-tête 56 px,
    // marges de la page 2 × 24 px) : la page ne défile pas, seul son contenu défile, au-dessus de la barre flottante.
    <div className="relative flex flex-1 flex-col overflow-hidden md:h-[calc(100svh-7.5rem)] md:flex-none rounded-2xl bg-zinc-800 bg-[radial-gradient(rgb(255_255_255/0.07)_1px,transparent_1px)] [background-size:18px_18px] text-white ring-1 ring-white/10">
      {/* Sur petit écran, le catalogue passe par-dessus le plan de travail : assez de hauteur pour y choisir. */}
      <div className={cn("relative flex min-h-0 flex-1", catalogOpen && "max-md:min-h-[32rem]")}>
        <div className="relative min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
          {/* Taille d'écran réglée : chacune a sa disposition (celle de cet écran est choisie d'emblée). */}
          <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            <Select
              items={screenOptions}
              value={String(cols)}
              onValueChange={(v) => v && setPicked(Number(v) as Columns)}
            >
              <SelectTrigger
                aria-label={t("settings.screenLabel")}
                className="min-w-56 border-white/15 bg-white/10 text-white hover:bg-white/15 [&_svg]:text-white/70"
              >
                <Monitor />
                <SelectValue />
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false}>
                {screenOptions.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    <span className="flex-1">{o.label}</span>
                    {o.current && (
                      <span className="bg-primary size-1.5 shrink-0 self-center rounded-full" aria-hidden="true" />
                    )}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-white/60">
              {cols === screenCols && t("settings.thisScreen")}
              {cols === screenCols && !hasOwn(grid) && !drafts[cols] && " · "}
              {!hasOwn(grid) && !drafts[cols] && t("settings.adapted")}
            </p>
          </div>

          <div
            ref={containerRef}
            style={{ maxWidth: PREVIEW_WIDTH[cols] }}
            className={cn(
              "relative mx-auto",
              // Ombre de la case visée pendant un déplacement, aux couleurs de l'application : la case comprend l'espace
              // sous le widget, l'ombre (pseudo-élément) s'arrête au-dessus, arrondie sur ses quatre coins.
              "[&_.react-grid-placeholder]:bg-transparent! [&_.react-grid-placeholder]:opacity-100!",
              "[&_.react-grid-placeholder]:after:bg-primary/30 [&_.react-grid-placeholder]:after:absolute [&_.react-grid-placeholder]:after:inset-x-0 [&_.react-grid-placeholder]:after:top-0 [&_.react-grid-placeholder]:after:bottom-4 [&_.react-grid-placeholder]:after:rounded-xl [&_.react-grid-placeholder]:after:content-['']",
            )}
          >
            {/* Largeur connue seulement une fois le conteneur mesuré. */}
            {mounted && width > 0 && (
              <>
                {/* Repères des colonnes. */}
                <div
                  className="pointer-events-none absolute inset-0 grid gap-x-4"
                  style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
                  aria-hidden
                >
                  {Array.from({ length: cols }, (_, i) => (
                    <div key={i} className="rounded-lg bg-white/[0.03]" />
                  ))}
                </div>
                <ReactGridLayout
                  // Une grille par taille d'écran : changer de taille repart de sa disposition.
                  key={cols}
                  width={width}
                  layout={items}
                  gridConfig={gridConfig(cols)}
                  // Tout le widget se déplace, sauf depuis ses boutons d'action.
                  dragConfig={{ cancel: ".widget-action" }}
                  resizeConfig={{ handles: RESIZE_HANDLES, handleComponent: ResizeHandle }}
                  compactor={verticalCompactor}
                  // Dépôt depuis le catalogue : seulement un widget du catalogue (pas un fichier), à sa taille minimale.
                  dropConfig={{
                    enabled: true,
                    defaultItem: dragging ? minSizeIn(grid, dragging) : { w: 1, h: 18 },
                    onDragOver: (e) =>
                      dragged.current && e.dataTransfer?.types.includes(WIDGET_DRAG_TYPE)
                        ? minSizeIn(grid, dragged.current)
                        : false,
                  }}
                  onDrop={onDrop}
                  // Grille vide : une hauteur suffisante pour y déposer un widget.
                  className="min-h-60"
                  onLayoutChange={sync}
                  onDragStop={onStop("moved")}
                  onResizeStop={onStop("resized")}
                >
                  {shown.map(({ id, w, h }) => {
                    const Icon = icon(id);
                    return (
                      <div
                        key={id}
                        // La case comprend l'espace sous le bloc (16 px) : le bloc s'arrête au-dessus.
                        className="group pb-4"
                      >
                        <div className="bg-background text-foreground group-hover:ring-primary/60 group-focus-within:ring-primary relative h-full cursor-grab overflow-hidden rounded-xl shadow-lg ring-1 shadow-black/30 ring-white/10 transition-shadow active:cursor-grabbing">
                          {/* Le vrai bloc, en aperçu (ni clic ni focus à l'intérieur). */}
                          <div inert className="pointer-events-none h-full overflow-hidden select-none">
                            {isWidgetAutoHeight(id) ? (
                              <AutoHeightMeasure onRows={(rows) => setWidgetRows(id, rows)}>
                                <WidgetView id={id} w={w} h={h} cols={cols} />
                              </AutoHeightMeasure>
                            ) : (
                              <WidgetView id={id} w={w} h={h} cols={cols} />
                            )}
                          </div>
                          {!available(id) && (
                            <div className="bg-background/80 absolute inset-0 grid place-items-center p-4 text-center">
                              <p className="text-muted-foreground flex items-center gap-1.5 text-xs">
                                <Lock className="size-3.5" /> {t("settings.unavailable")}
                              </p>
                            </div>
                          )}
                          {/*
                        Barre du bloc (au survol, au toucher ou au focus clavier) : nom, commandes clavier, retirer.
                      */}
                          <div className="bg-background/90 absolute inset-x-2 top-2 flex items-center gap-1 rounded-lg border p-1 shadow-sm backdrop-blur transition-opacity [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:group-hover:opacity-100">
                            <button
                              type="button"
                              onKeyDown={onKeyDown(id)}
                              aria-label={t("settings.drag", { name: name(id) })}
                              aria-describedby="home-layout-keys"
                              className="hover:bg-muted focus-visible:ring-ring flex min-w-0 flex-1 cursor-grab items-center gap-2 rounded-md px-2 py-1 text-left outline-none focus-visible:ring-2 active:cursor-grabbing"
                            >
                              <GripHorizontal className="text-muted-foreground size-4 shrink-0" />
                              <Icon className="text-primary size-4 shrink-0" />
                              <span className="truncate text-sm font-medium">{name(id)}</span>
                            </button>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              className="widget-action"
                              onClick={() => change(hideWidget(layout, id), t("settings.hidden", { name: name(id) }))}
                              aria-label={t("settings.hide", { name: name(id) })}
                            >
                              <EyeOff />
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </ReactGridLayout>
              </>
            )}
          </div>
          <p id="home-layout-keys" className="sr-only">
            {t("settings.keys")}
          </p>
          <p aria-live="polite" className="sr-only">
            {announce}
          </p>
        </div>

        {catalogOpen && (
          <WidgetCatalog
            id="home-layout-catalog"
            widgets={catalog.map((p) => p.id)}
            onAdd={add}
            onDragStart={(id) => {
              dragged.current = id;
              setDragging(id);
            }}
            onDragEnd={endDrag}
            onClose={() => setCatalogOpen(false)}
          />
        )}
      </div>

      {/* Validation de la nouvelle disposition : barre flottante, toujours visible en bas du plan de travail. */}
      <div className="z-20 mx-4 mb-4 flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl bg-zinc-900/95 px-3 py-3 shadow-2xl ring-1 shadow-black/50 ring-white/10 backdrop-blur sm:mx-6 sm:mb-6 sm:px-5">
        <p className={cn("text-sm", { "font-medium text-white": dirty, "text-white/60": !dirty })} role="status">
          {dirty ? t("settings.unsaved") : t("settings.upToDate")}
        </p>
        <div className="ml-auto flex flex-wrap gap-2">
          <Button
            variant="ghost"
            className={cn(footerButton, catalogOpen && "bg-white/10 text-white")}
            aria-expanded={catalogOpen}
            aria-controls="home-layout-catalog"
            onClick={() => setCatalogOpen((open) => !open)}
          >
            <Plus /> {t("settings.catalogTitle")}
            {catalog.length > 0 && (
              <span className="bg-primary text-primary-foreground grid h-5 min-w-5 place-items-center rounded-full px-1 text-xs tabular-nums">
                {catalog.length}
              </span>
            )}
          </Button>
          <Button
            variant="ghost"
            className={footerButton}
            disabled={isDefaultLayout(layout, grid)}
            onClick={() => change(firstVisitLayout(grid), t("settings.resetDone"))}
          >
            <RotateCcw /> {t("settings.reset")}
          </Button>
          <Button variant="ghost" className={footerButton} disabled={!dirty} onClick={discard}>
            <Undo2 /> {t("settings.discard")}
          </Button>
          <Button disabled={!dirty} onClick={commit}>
            <Check /> {t("settings.save")}
          </Button>
        </div>
      </div>
    </div>
  );
}

/** Épaisseur des bords actifs, taille des coins et espace sous le bloc (compris dans sa case), en pixels. */
const EDGE = 8;
const CORNER = 16;
const BELOW = GRID.gap;

/** Zone active de chaque poignée, posée sur le bord ou le coin du bloc visible (pas sur l'espace en dessous). */
const HANDLE_ZONES: Record<ResizeHandleAxis, React.CSSProperties> = {
  n: { top: 0, left: CORNER, right: CORNER, height: EDGE, width: "auto", cursor: "ns-resize" },
  s: { bottom: BELOW, left: CORNER, right: CORNER, height: EDGE, width: "auto", cursor: "ns-resize" },
  e: { right: 0, top: CORNER, bottom: BELOW + CORNER, width: EDGE, height: "auto", cursor: "ew-resize" },
  w: { left: 0, top: CORNER, bottom: BELOW + CORNER, width: EDGE, height: "auto", cursor: "ew-resize" },
  nw: { top: 0, left: 0, width: CORNER, height: CORNER, cursor: "nwse-resize" },
  ne: { top: 0, right: 0, width: CORNER, height: CORNER, cursor: "nesw-resize" },
  sw: { bottom: BELOW, left: 0, width: CORNER, height: CORNER, cursor: "nesw-resize" },
  se: { bottom: BELOW, right: 0, width: CORNER, height: CORNER, cursor: "nwse-resize" },
};

/**
 * Poignée de redimensionnement, invisible : le curseur indique le sens (bord gauche ou droit : largeur ; haut ou bas :
 * hauteur ; coin : les deux). Au survol du bloc, un repère marque chaque coin.
 */
function ResizeHandle(axis: ResizeHandleAxis, ref: React.Ref<HTMLElement>) {
  const corner = axis.length === 2;
  return (
    <span
      ref={ref as React.Ref<HTMLSpanElement>}
      // Le style en ligne remplace la position, la taille et la rotation données par react-grid-layout.
      style={{ ...HANDLE_ZONES[axis], position: "absolute", margin: 0, transform: "none", opacity: 1, zIndex: 20 }}
      className={`react-resizable-handle react-resizable-handle-${axis} after:hidden`}
    >
      {corner && (
        <span
          aria-hidden="true"
          className={cn(
            "border-primary absolute size-2.5 opacity-0 transition-opacity [.react-grid-item:hover_&]:opacity-100",
            { "top-1 border-t-2": axis.includes("n"), "bottom-1 border-b-2": !axis.includes("n") },
            { "left-1 border-l-2": axis.includes("w"), "right-1 border-r-2": !axis.includes("w") },
            ({ nw: "rounded-tl", ne: "rounded-tr", sw: "rounded-bl", se: "rounded-br" } as Record<string, string>)[
              axis
            ],
          )}
        />
      )}
    </span>
  );
}
