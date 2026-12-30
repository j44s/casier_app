import type { TierRole } from "@casier/tiers/domain/tier";

import type { Item } from "../../domain/item";
import type { DocSpace } from "../../domain/private-folder";

/** Emplacement : un dossier, la racine d'un espace (partagé ou privé), ou la corbeille de l'espace. */
export type Location = { kind: "folder"; id: string | null; space: DocSpace; trash?: boolean };

export const locKey = (l: Location) => `${l.id ?? `root-${l.space}`}${l.trash ? ":corbeille" : ""}`;

export const folderLoc = (id: string | null, space: DocSpace = "shared", trash = false): Location => ({
  kind: "folder",
  id: trash ? null : id,
  space,
  trash,
});

/** Rôle du tiers si `item` est un sous-dossier direct d'une racine `Clients/` ou `Fournisseurs/`. */
export function tierRoleForFolder(item: Item, map: Map<string, Item>): TierRole | null {
  if (item.type !== "folder" || item.parentId === null) return null;
  const parent = map.get(item.parentId);
  if (!parent || parent.parentId !== null) return null;
  return parent.folderType === "client" || parent.folderType === "fournisseur" ? parent.folderType : null;
}

/** Élément voisin dans la direction d'une flèche, d'après la position à l'écran (grille, liste, pellicule). */
export function neighbor(els: HTMLElement[], cur: HTMLElement | null, key: string): HTMLElement | undefined {
  if (!cur) return els[0];
  const r = cur.getBoundingClientRect();
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;
  let best: HTMLElement | undefined;
  let bestScore = Infinity;
  for (const el of els) {
    if (el === cur) continue;
    const b = el.getBoundingClientRect();
    const dx = b.left + b.width / 2 - cx;
    const dy = b.top + b.height / 2 - cy;
    const sameRow = Math.abs(dy) < r.height / 2;
    let score = Infinity;
    if (key === "ArrowRight" && sameRow && dx > 1) score = dx;
    if (key === "ArrowLeft" && sameRow && dx < -1) score = -dx;
    if (key === "ArrowDown" && dy > 1) score = Math.round(dy) * 10_000 + Math.abs(dx);
    if (key === "ArrowUp" && dy < -1) score = Math.round(-dy) * 10_000 + Math.abs(dx);
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }
  return best;
}
