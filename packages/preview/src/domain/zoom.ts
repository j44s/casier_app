import type { PreviewKind } from "./file";

/**
 * Zoom de l'aperçu, en pourcentage de la taille « ajustée » : 100 = document ajusté à la zone (image entière, PDF à
 * la largeur). Un seul modèle pour tous les types : pas de saut de taille en passant d'« ajusté » à un pourcentage.
 */
export type Zoom = number;

export const FIT_ZOOM = 100;
export const ZOOM_STEPS = [50, 75, 100, 125, 150, 200, 300] as const;

/** Types de fichiers dont l'aperçu règle le zoom (les autres ont leurs propres commandes). */
export const isZoomable = (kind: PreviewKind) => kind === "image" || kind === "pdf" || kind === "text";

/** Cran suivant (`dir` = 1) ou précédent (-1) ; reste sur place au bout. */
export function stepZoom(zoom: Zoom, dir: 1 | -1): Zoom {
  const steps = dir > 0 ? ZOOM_STEPS.filter((s) => s > zoom) : ZOOM_STEPS.filter((s) => s < zoom).reverse();
  return steps[0] ?? zoom;
}
