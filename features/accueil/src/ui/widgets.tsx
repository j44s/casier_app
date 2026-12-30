"use client";

import { RotateCw, TriangleAlert } from "lucide-react";
import * as React from "react";

import { useServices } from "@casier/account/lib/access-store";
import { Button } from "@casier/ui/components/button";
import { ErrorBoundary } from "@casier/ui/custom/error-boundary";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { fractionOf, type WidgetDefinition } from "@casier/ui/widgets/define-widget";
import { WidgetSizeProvider } from "@casier/ui/widgets/widget-size";

import { type Columns, type Grid, rowsFor, type WidgetSpec } from "../domain/layout";
import { WIDGETS, type WidgetId } from "./widgets.generated";

const IDS = Object.keys(WIDGETS) as WidgetId[];

/** Caractéristiques des widgets pour la grille : largeurs en fraction, hauteurs en lignes (converties des pixels). */
const WIDGET_SPECS: readonly WidgetSpec[] = IDS.map((id) => {
  const { min, maxWidth, minHeight, maxHeight, firstVisit } = WIDGETS[id] as WidgetDefinition;
  const minPx = minHeight === undefined ? min.px : Math.max(min.px, minHeight);
  const maxW = maxWidth === undefined ? undefined : fractionOf(maxWidth);
  const maxH = maxHeight === undefined ? undefined : rowsFor(maxHeight);
  return {
    id,
    min: { w: fractionOf(min.w), h: rowsFor(minPx) },
    ...(maxW !== undefined || maxH !== undefined ? { max: { w: maxW, h: maxH } } : {}),
    firstVisit: firstVisit && {
      order: firstVisit.order,
      w: firstVisit.w === undefined ? undefined : fractionOf(firstVisit.w),
      h: firstVisit.px === undefined ? undefined : rowsFor(firstVisit.px),
    },
  };
});

/** Indique si le contenu d'un widget défile lorsqu'il dépasse sa case (défaut : `true`). */
export const isWidgetScrollable = (id: string) => WIDGETS[id as WidgetId].scrollable !== false;

/** Indique si la hauteur d'un widget suit automatiquement celle de son contenu. */
export const isWidgetAutoHeight = (id: string) => WIDGETS[id as WidgetId].autoHeight === true;

/** Mesure la hauteur naturelle de son contenu et remonte le nombre de lignes de grille correspondant. */
export function AutoHeightMeasure({ onRows, children }: { onRows: (rows: number) => void; children: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const onRowsRef = React.useRef(onRows);
  onRowsRef.current = onRows;

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const px = Math.ceil(el.getBoundingClientRect().height);
      if (px > 0) onRowsRef.current(rowsFor(px));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return <div ref={ref}>{children}</div>;
}

/** Grille de l'accueil pour ce nombre de colonnes (une par nombre, pour garder la même référence). */
const GRIDS = new Map<Columns, Grid>();
export const gridOf = (cols: Columns): Grid => {
  if (!GRIDS.has(cols)) GRIDS.set(cols, { cols, specs: WIDGET_SPECS });
  return GRIDS.get(cols)!;
};

/**
 * Composant de chaque widget, créé à son premier affichage (le code d'un widget jamais affiché n'est pas chargé) et
 * recréé après un échec de chargement, pour que « Réessayer » relance l'import.
 */
const components = new Map<string, React.ComponentType>();
const componentOf = (id: string) => {
  if (!components.has(id)) components.set(id, React.lazy(WIDGETS[id as WidgetId].load));
  return components.get(id)!;
};

/**
 * Widget à la taille de sa case (`w` × `h` sur une grille de `cols` colonnes), avec un squelette pendant le chargement de son code et un message en cas d'erreur (chargement ou rendu) :
 * un widget en échec ne bloque ni l'accueil ni les autres widgets.
 */
export function WidgetView({ id, w, h, cols }: { id: string; w: number; h: number; cols: number }) {
  const { t } = useTranslation(["accueil", "common"]);
  const [attempt, setAttempt] = React.useState(0);
  const Component = componentOf(id);
  return (
    <ErrorBoundary
      key={attempt}
      fallback={() => (
        <div
          role="alert"
          className="bg-card grid h-full min-h-24 place-content-center justify-items-center gap-2 rounded-xl border p-4 text-center"
        >
          <TriangleAlert className="text-destructive size-5" aria-hidden="true" />
          <p className="text-muted-foreground text-sm">{t("widgetError")}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              components.delete(id);
              setAttempt((n) => n + 1);
            }}
          >
            <RotateCw /> {t("common:actions.retry")}
          </Button>
        </div>
      )}
    >
      <React.Suspense fallback={<div className="bg-muted h-full min-h-24 animate-pulse rounded-xl" />}>
        {/* Taille donnée au widget (case, grille, pixels), pour qu'il adapte son affichage (`useWidgetSize`). */}
        <WidgetSizeProvider w={w} h={h} cols={cols}>
          <Component />
        </WidgetSizeProvider>
      </React.Suspense>
    </ErrorBoundary>
  );
}

/** Nom, description et icône d'un widget (textes de son paquet), et s'il est permis par les droits. */
export function useWidgetInfo() {
  const { t } = useTranslation();
  const { can } = useServices();
  // Clés construites : leur présence est vérifiée par `npm run widgets`, pas par le typage d'i18next.
  const text = t as unknown as (key: string) => string;
  return {
    name: (id: string) => text(`${WIDGETS[id as WidgetId].ns}:widgets.${id}.name`),
    description: (id: string) => text(`${WIDGETS[id as WidgetId].ns}:widgets.${id}.description`),
    icon: (id: string) => WIDGETS[id as WidgetId].icon,
    available: (id: string) => {
      const { service } = WIDGETS[id as WidgetId];
      return service === null || can(service);
    },
  };
}
