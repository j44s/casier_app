"use client";

import * as React from "react";

/**
 * Taille donnée à un widget de l'accueil (ADR 0018) : sa case en colonnes (`w`) et en lignes (`h`), le nombre de
 * colonnes de la grille (`cols` : 12, 8, 6 ou 4 selon l'écran) et sa taille visible en pixels (`width`, `height`).
 */
type WidgetBox = { w: number; h: number; cols: number; width: number; height: number };

const WidgetSizeContext = React.createContext<WidgetBox | null>(null);

/**
 * Fournit au widget sa taille (posé par l'accueil autour de chaque widget) : la case vient de la grille, la taille
 * en pixels est mesurée (elle suit le redimensionnement de la fenêtre et du widget).
 */
export function WidgetSizeProvider({
  w,
  h,
  cols,
  children,
}: {
  w: number;
  h: number;
  cols: number;
  children: React.ReactNode;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [px, setPx] = React.useState({ width: 0, height: 0 });
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry!.contentRect;
      setPx((prev) =>
        prev.width === Math.round(width) && prev.height === Math.round(height)
          ? prev
          : { width: Math.round(width), height: Math.round(height) },
      );
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const box = React.useMemo(() => ({ w, h, cols, ...px }), [w, h, cols, px]);
  return (
    <div ref={ref} className="h-full">
      <WidgetSizeContext.Provider value={box}>{children}</WidgetSizeContext.Provider>
    </div>
  );
}

/** Taille donnée à ce widget ; hors de l'accueil (aperçu isolé), une taille nulle. */
export const useWidgetSize = (): WidgetBox =>
  React.useContext(WidgetSizeContext) ?? { w: 0, h: 0, cols: 12, width: 0, height: 0 };

/**
 * Seuils d'une variante d'affichage : largeur et hauteur en pixels, part de la largeur de la grille (`share` : de 0
 * à 1, ex. 0.5 pour la moitié) ; `min…` : au moins, `max…` : au plus (bornes comprises).
 */
type VariantRule = Partial<
  Record<"minWidth" | "maxWidth" | "minHeight" | "maxHeight" | "minShare" | "maxShare", number>
>;

/**
 * Variante d'affichage d'un widget selon sa taille : la première des `variants` (dans l'ordre écrit, de la plus
 * exigeante à la moins exigeante) dont tous les seuils sont atteints, sinon `fallback`. Avant la première mesure
 * (taille nulle), `fallback`.
 *
 *   const variant = widgetVariant(useWidgetSize(), { compact: { maxHeight: 150 }, wide: { minWidth: 560 } }, "normal");
 */
export function widgetVariant<T extends string, F extends string>(
  box: WidgetBox,
  variants: Record<T, VariantRule>,
  fallback: F,
): T | F {
  if (box.width === 0) return fallback;
  const share = box.cols ? box.w / box.cols : 0;
  const within = (value: number, min = -Infinity, max = Infinity) => value >= min && value <= max;
  for (const [name, rule] of Object.entries(variants) as [T, VariantRule][]) {
    if (
      within(box.width, rule.minWidth, rule.maxWidth) &&
      within(box.height, rule.minHeight, rule.maxHeight) &&
      within(share, rule.minShare, rule.maxShare)
    )
      return name;
  }
  return fallback;
}
