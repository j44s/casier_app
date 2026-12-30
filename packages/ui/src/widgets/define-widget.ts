import type { LucideIcon } from "lucide-react";
import type * as React from "react";

import type { ServiceId } from "@casier/core/services";

/**
 * Largeur en fraction de la grille (`"1/4"`, `"1/3"`, `"1/2"`, `1` : toute la largeur), quel que soit son nombre de
 * colonnes (12, 9, 6 ou 4 selon l'écran ; arrondi à la colonne au-dessus), et hauteur visible en pixels.
 */
type WidgetSize = { w: 1 | `${number}/${number}`; px: number };

/** Place à la première visite : son rang et, si besoin, une taille de départ (sinon sa taille minimale). */
type FirstVisit = { order: number } & Partial<WidgetSize>;

/**
 * Fiche d'un widget de l'accueil (ADR 0018), dans `features/<paquet>/src/ui/widgets/<nom>.widget.tsx` ; le registre
 * est généré par `npm run widgets`. Nom et description : `widgets.<id>.name` et `widgets.<id>.description` dans les
 * textes du paquet.
 */
export type WidgetDefinition = {
  icon: LucideIcon;
  /** Service requis (`null` : visible de tous). */
  service: ServiceId | null;
  /**
   * Taille minimale : un widget ajouté arrive à cette taille, puis la personne l'agrandit à son goût. Le widget adapte
   * son affichage à la taille qu'on lui donne (`useWidgetSize`, `widgetVariant` de `./widget-size`).
   */
  min: WidgetSize;
  /** Largeur maximale optionnelle, en fraction de la grille (ex. `"1/2"`, `1`). */
  maxWidth?: WidgetSize["w"];
  /** Hauteur minimale optionnelle en pixels (complète `min.px` : le plus grand des deux s'applique). */
  minHeight?: number;
  /** Hauteur maximale optionnelle en pixels. */
  maxHeight?: number;
  /** Autorise le défilement si le contenu dépasse la case (défaut : `true` ; `false` pour masquer le débordement). */
  scrollable?: boolean;
  /** Adapte automatiquement la hauteur du widget à celle de son contenu (pas de défilement ni de poignée verticale). */
  autoHeight?: boolean;
  /** Affiché à la première visite (rang, taille de départ) ; absent : seulement dans le catalogue du réglage. */
  firstVisit?: FirstVisit;
  /** Composant, chargé seulement quand le widget est affiché. */
  load: () => Promise<{ default: React.ComponentType }>;
};

/** Widget d'une fiche qui en déclare plusieurs : son identifiant, unique dans l'application, est écrit en clair. */
type WidgetEntry = WidgetDefinition & { id: string };

/**
 * Déclare la fiche d'un fichier `*.widget.tsx` (export par défaut) :
 * - un widget : son identifiant est le nom du fichier (`to-sort.widget.tsx` → `toSort`) ;
 * - un tableau : plusieurs widgets du même paquet, chacun avec son `id` (texte littéral, lu par `npm run widgets`).
 */
export function defineWidget(definition: WidgetDefinition): WidgetDefinition;
export function defineWidget<const T extends readonly WidgetEntry[]>(definitions: T): T;
export function defineWidget(definition: WidgetDefinition | readonly WidgetEntry[]) {
  return definition;
}

/** Fraction de la largeur en nombre (`"1/4"` → 0.25), ramenée entre un douzième et 1. */
export function fractionOf(w: WidgetSize["w"]): number {
  const [a, b] = typeof w === "number" ? [w, 1] : w.split("/").map(Number);
  const value = b ? a! / b : 1;
  return Number.isFinite(value) ? Math.min(1, Math.max(1 / 12, value)) : 1;
}

/** Widget `id` d'une fiche (un seul widget, ou tableau) ; utilisé par le registre généré. */
export function widgetOf(fiche: WidgetDefinition | readonly WidgetEntry[], id: string): WidgetDefinition {
  if (!Array.isArray(fiche)) return fiche as WidgetDefinition;
  const found = (fiche as readonly WidgetEntry[]).find((w) => w.id === id);
  if (!found) throw new Error(`Widget « ${id} » absent de sa fiche`);
  return found;
}
