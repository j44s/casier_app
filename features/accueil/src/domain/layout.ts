/**
 * Disposition de l'accueil, façon écran d'accueil Android : chaque widget a une position et une taille sur une grille
 * (colonnes × lignes), avec une taille minimale propre. Le nombre de colonnes suit la largeur de l'écran (12, 9, 6 ou
 * 4) et chaque nombre de colonnes a sa disposition. Réglée dans « Accueil » (espace utilisateur).
 */
import { verticalCompactor } from "react-grid-layout/core";

/** Nombres de colonnes de la grille, du plus grand écran au plus petit. */
export const COLUMNS = [12, 9, 6, 4] as const;
export type Columns = (typeof COLUMNS)[number];

/**
 * Grille : colonnes séparées de 16 px ; en hauteur, des lignes fines de 8 px pour régler chaque widget presque au pixel
 * près. L'espace vertical entre deux widgets (16 px) est pris en bas de la case de chacun : un widget de `h` lignes
 * mesure `h × 8 − 16` px (accueil et réglage identiques).
 */
export const GRID = { rowHeight: 8, gap: 16 } as const;

/** Nombre de lignes pour un widget visible de `px` pixels de haut. */
export const rowsFor = (px: number) => Math.ceil((px + GRID.gap) / GRID.rowHeight);

/** Position et taille en cases (`x`, `w` en colonnes ; `y`, `h` en lignes), et visibilité. */
type WidgetPlacement = { id: string; x: number; y: number; w: number; h: number; visible: boolean };
export type HomeLayout = WidgetPlacement[];

/**
 * Caractéristiques d'un widget utiles à la grille : largeurs en fraction de la grille (`0.25` : un quart, quel que
 * soit le nombre de colonnes), hauteurs en lignes. Taille minimale (un widget ajouté arrive à cette taille, puis la
 * personne l'agrandit ; il adapte son affichage à la taille qu'on lui donne) et place à la première visite (rang,
 * taille de départ ; absente : seulement dans le catalogue). Fournies par le registre des widgets (ADR 0018) : le
 * domaine n'en connaît aucun.
 */
export type WidgetSpec = {
  id: string;
  min: { w: number; h: number };
  /** Bornes maximales optionnelles : largeur en fraction de la grille, hauteur en lignes. */
  max?: { w?: number; h?: number };
  firstVisit?: { order: number; w?: number; h?: number };
};

/** Une grille : son nombre de colonnes et les widgets qu'elle peut recevoir. */
export type Grid = { cols: Columns; specs: readonly WidgetSpec[] };

/** Fraction de la largeur → nombre de colonnes (arrondi au-dessus, au moins 1, au plus toute la grille). */
const columnsOf = (fraction: number, cols: number) => Math.min(cols, Math.max(1, Math.ceil(fraction * cols - 1e-9)));

/** Taille minimale d'un widget, en cases de cette grille. */
export function minSizeIn(grid: Grid, id: string) {
  const spec = grid.specs.find((s) => s.id === id);
  return spec ? { w: columnsOf(spec.min.w, grid.cols), h: spec.min.h } : { w: 1, h: 1 };
}

/** Taille maximale d'un widget, en cases de cette grille (au moins sa taille minimale). */
export function maxSizeIn(grid: Grid, id: string): { w: number; h?: number } {
  const spec = grid.specs.find((s) => s.id === id);
  const min = minSizeIn(grid, id);
  const w = spec?.max?.w === undefined ? grid.cols : Math.max(min.w, columnsOf(spec.max.w, grid.cols));
  const h = spec?.max?.h === undefined ? undefined : Math.max(min.h, spec.max.h);
  return { w, ...(h !== undefined ? { h } : {}) };
}

const isCell = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0;

/** Taille et position ramenées dans la grille, minimums et maximums respectés. */
function fit(p: WidgetPlacement, grid: Grid): WidgetPlacement {
  const min = minSizeIn(grid, p.id);
  const max = maxSizeIn(grid, p.id);
  const w = Math.min(Math.max(p.w, min.w), max.w);
  const h = max.h === undefined ? Math.max(p.h, min.h) : Math.min(Math.max(p.h, min.h), max.h);
  return { ...p, w, h, x: Math.min(p.x, grid.cols - w) };
}

/** Ligne juste sous le widget le plus bas (où ajouter un widget). */
const bottom = (layout: HomeLayout) => layout.reduce((max, p) => Math.max(max, p.visible ? p.y + p.h : 0), 0);

/** Widget masqué, à sa taille minimale : il attend dans le catalogue du réglage. */
const hidden = (grid: Grid, id: string, y: number): WidgetPlacement => ({
  id,
  x: 0,
  y,
  ...minSizeIn(grid, id),
  visible: false,
});

/** Widgets placés en lignes, de gauche à droite, dans l'ordre donné ; les widgets de la grille absents sont masqués. */
function flow(items: readonly { id: string; w: number; h: number }[], grid: Grid): HomeLayout {
  const out: HomeLayout = [];
  let x = 0;
  let y = 0;
  let rowHeight = 0;
  for (const item of items) {
    const w = Math.min(item.w, grid.cols);
    if (x + w > grid.cols) {
      y += rowHeight;
      x = 0;
      rowHeight = 0;
    }
    out.push(fit({ id: item.id, x, y, w, h: item.h, visible: true }, grid));
    x += w;
    rowHeight = Math.max(rowHeight, item.h);
  }
  for (const { id } of grid.specs) if (!out.some((p) => p.id === id)) out.push(hidden(grid, id, bottom(out)));
  return out;
}

/**
 * Disposition de première visite (et « Rétablir la disposition par défaut ») : les widgets qui ont une place
 * `firstVisit`, dans l'ordre de leur rang, à leur taille de départ (sinon minimale) ; les autres masqués.
 */
export function firstVisitLayout(grid: Grid): HomeLayout {
  const first = grid.specs.filter((s) => s.firstVisit).sort((a, b) => a.firstVisit!.order - b.firstVisit!.order);
  return flow(
    first.map(({ id, firstVisit }) => {
      const min = minSizeIn(grid, id);
      return {
        id,
        w: firstVisit!.w === undefined ? min.w : columnsOf(firstVisit!.w, grid.cols),
        h: Math.max(firstVisit!.h ?? 0, min.h),
      };
    }),
    grid,
  );
}

/**
 * Disposition enregistrée pour une grille, remise d'aplomb : widgets inconnus ou en double retirés, tailles ramenées
 * aux minimums et à la grille ; un widget ajouté depuis rejoint le catalogue (masqué). `null` : rien d'exploitable.
 */
function normalizeLayout(stored: unknown, grid: Grid): HomeLayout | null {
  if (!Array.isArray(stored)) return null;
  const known = new Set(grid.specs.map((s) => s.id));
  const seen = new Set<string>();
  const out: HomeLayout = [];
  for (const raw of stored) {
    const { id, x, y, w, h, visible } = (raw ?? {}) as Record<string, unknown>;
    if (typeof id !== "string" || !known.has(id) || seen.has(id)) continue;
    if (![x, y, w, h].every(isCell)) return null;
    seen.add(id);
    out.push(
      fit({ id, x: x as number, y: y as number, w: w as number, h: h as number, visible: visible !== false }, grid),
    );
  }
  if (out.length === 0) return null;
  for (const { id } of grid.specs) if (!seen.has(id)) out.push(hidden(grid, id, bottom(out)));
  return out;
}

/**
 * Dispositions enregistrées, par nombre de colonnes. Ancien format (une seule liste, grille de 12 colonnes) : repris
 * pour 12 colonnes.
 */
function savedLayouts(stored: unknown): Partial<Record<Columns, unknown>> {
  if (Array.isArray(stored)) return { 12: stored };
  if (!stored || typeof stored !== "object") return {};
  const out: Partial<Record<Columns, unknown>> = {};
  for (const cols of COLUMNS) if (String(cols) in stored) out[cols] = (stored as Record<string, unknown>)[cols];
  return out;
}

/**
 * Disposition d'une autre grille adaptée à celle-ci : mêmes widgets affichés, dans le même ordre de lecture, largeurs
 * à la même proportion (au moins la largeur minimale), mêmes hauteurs, replacés en lignes.
 */
function adaptLayout(source: HomeLayout, from: Columns, grid: Grid): HomeLayout {
  const shown = source.filter((p) => p.visible).sort((a, b) => a.y - b.y || a.x - b.x);
  return flow(
    shown.map((p) => ({
      id: p.id,
      // Proportion gardée, minimum respecté (`fit`).
      w: Math.max(1, Math.round((p.w * grid.cols) / from)),
      h: p.h,
    })),
    grid,
  );
}

/**
 * Disposition affichée pour une grille : celle enregistrée pour ce nombre de colonnes ; sinon celle de la grille
 * enregistrée la plus proche (la plus large d'abord), adaptée ; sinon celle de la première visite.
 */
export function layoutFor(stored: unknown, grid: Grid): HomeLayout {
  const saved = savedLayouts(stored);
  const own = normalizeLayout(saved[grid.cols], grid);
  if (own) return own;
  const nearest = [...COLUMNS]
    .filter((c) => c !== grid.cols)
    .sort((a, b) => Math.abs(a - grid.cols) - Math.abs(b - grid.cols) || b - a);
  for (const cols of nearest) {
    const other = normalizeLayout(saved[cols], { cols, specs: grid.specs });
    if (other) return adaptLayout(other, cols, grid);
  }
  return firstVisitLayout(grid);
}

/** Valeur à enregistrer : les dispositions déjà enregistrées, avec celles-ci en plus (ou à la place). */
export function withLayouts(
  stored: unknown,
  layouts: Partial<Record<Columns, HomeLayout>>,
): Partial<Record<Columns, unknown>> {
  return { ...savedLayouts(stored), ...layouts };
}

/** La grille a-t-elle sa propre disposition enregistrée (sinon, elle est adaptée d'une autre) ? */
export const hasOwnLayout = (stored: unknown, grid: Grid) =>
  normalizeLayout(savedLayouts(stored)[grid.cols], grid) !== null;

/** Case occupée par un widget dans la grille (`i` : son identifiant), telle que la renvoie la grille interactive. */
type GridCell = { i: string; x: number; y: number; w: number; h: number };

/** Applique positions et tailles venues de la grille (glisser, redimensionner), en gardant les widgets masqués. */
export function applyPlacements(layout: HomeLayout, cells: readonly GridCell[], grid: Grid): HomeLayout {
  const byId = new Map(cells.map((c) => [c.i, c]));
  return layout.map((p) => {
    const c = byId.get(p.id);
    return c ? fit({ ...p, x: c.x, y: c.y, w: c.w, h: c.h }, grid) : p;
  });
}

/** Masque un widget (il garde sa taille pour le jour où il revient). */
export const hideWidget = (layout: HomeLayout, id: string): HomeLayout =>
  layout.map((p) => (p.id === id ? { ...p, visible: false } : p));

/** Réaffiche un widget en bas de la grille, à la taille qu'il avait (sa taille minimale s'il n'a jamais été affiché). */
export const showWidget = (layout: HomeLayout, id: string): HomeLayout =>
  layout.map((p) => (p.id === id ? { ...p, visible: true, x: 0, y: bottom(layout) } : p));

/** Affiche un widget à la case où il a été déposé (glisser depuis le catalogue), à sa taille minimale. */
export function placeWidget(layout: HomeLayout, id: string, at: { x: number; y: number }, grid: Grid): HomeLayout {
  const min = minSizeIn(grid, id);
  return layout.map((p) =>
    p.id === id ? fit({ ...p, ...min, x: Math.max(0, at.x), y: Math.max(0, at.y), visible: true }, grid) : p,
  );
}

/** Déplace (`dx`, `dy`) ou redimensionne (`dw`, `dh`) un widget d'un cran (clavier), dans les limites de la grille. */
export function nudgeWidget(
  layout: HomeLayout,
  id: string,
  { dx = 0, dy = 0, dw = 0, dh = 0 }: { dx?: number; dy?: number; dw?: number; dh?: number },
  grid: Grid,
): HomeLayout {
  return layout.map((p) =>
    p.id === id ? fit({ ...p, x: Math.max(0, p.x + dx), y: Math.max(0, p.y + dy), w: p.w + dw, h: p.h + dh }, grid) : p,
  );
}

/**
 * Widgets affichés, tassés vers le haut (sans les widgets masqués ni ceux hors des droits, qui ne laissent pas de
 * trou), dans l'ordre de lecture (ligne, puis colonne).
 */
export function placedWidgets(
  layout: HomeLayout,
  cols: Columns,
  isAvailable: (id: string) => boolean,
): WidgetPlacement[] {
  const shown = layout.filter((p) => p.visible && isAvailable(p.id));
  const compacted = verticalCompactor.compact(
    shown.map((p) => ({ i: p.id, x: p.x, y: p.y, w: p.w, h: p.h })),
    cols,
  );
  const byId = new Map(compacted.map((c) => [c.i, c]));
  return shown
    .map((p) => {
      const { x, y, w, h } = byId.get(p.id)!;
      return { ...p, x, y, w, h };
    })
    .sort((a, b) => a.y - b.y || a.x - b.x);
}

/** Les widgets affichés sont-ils ceux de la première visite, aux mêmes places ? (Les masqués ne comptent pas.) */
export function isDefaultLayout(layout: HomeLayout, grid: Grid) {
  const key = (l: HomeLayout) =>
    l
      .filter((p) => p.visible)
      .map(({ id, x, y, w, h }) => `${id}:${x},${y},${w},${h}`)
      .sort()
      .join(" ");
  return key(layout) === key(firstVisitLayout(grid));
}
