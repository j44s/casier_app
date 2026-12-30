import type { Item } from "./item";

export type ItemMap = Map<string, Item>;

/** Chemin depuis la racine jusqu'au dossier `id` (inclus). */
export function pathTo(map: ItemMap, id: string | null): Item[] {
  const out: Item[] = [];
  let cur = id ? map.get(id) : undefined;
  for (let depth = 0; cur && depth < 100; depth++) {
    out.unshift(cur);
    cur = cur.parentId ? map.get(cur.parentId) : undefined;
  }
  return out;
}

function descendants(map: ItemMap, id: string): Item[] {
  const out: Item[] = [];
  for (const it of map.values()) {
    if (it.parentId === id) {
      out.push(it);
      if (it.type === "folder") out.push(...descendants(map, it.id));
    }
  }
  return out;
}

export function countFiles(map: ItemMap, folderId: string): number {
  return descendants(map, folderId).filter((d) => d.type === "file").length;
}

/** Profondeur d'un élément dans l'arborescence : 0 = racine (`parentId === null`), 1 = 1er niveau, ≥ 2 = sous-dossier. */
function folderDepth(map: ItemMap, item: Item): number {
  let depth = 0;
  let cur = item.parentId ? map.get(item.parentId) : undefined;
  while (cur && depth < 100) {
    depth++;
    cur = cur.parentId ? map.get(cur.parentId) : undefined;
  }
  return depth;
}

/**
 * Un élément peut-il être déplacé ?
 * - Fichier : oui (vers un dossier autre qu'un dossier racine).
 * - Dossier de 1er niveau (profondeur 1) : oui (uniquement vers un autre dossier racine).
 * - Dossier racine (profondeur 0) et autres dossiers (profondeur ≥ 2) : non.
 */
export function isMovable(map: ItemMap, item: Item): boolean {
  if (item.type === "file") return true;
  return folderDepth(map, item) === 1;
}

/**
 * Vrai si `item` peut être déplacé dans `targetId` :
 * - Jamais vers la racine absolue (`null`), ni dans lui-même ou un de ses descendants.
 * - Fichier : uniquement vers un dossier autre qu'un dossier racine (profondeur ≥ 1).
 * - Dossier de 1er niveau (profondeur 1) : uniquement vers un autre dossier racine typé (profondeur 0).
 * - Dossier racine ou dossier de profondeur ≥ 2 : jamais.
 */
export function canMoveInto(map: ItemMap, item: Item, targetId: string | null): boolean {
  if (targetId === null || targetId === item.id) return false;
  const target = map.get(targetId);
  if (!target || target.type !== "folder") return false;
  if (descendants(map, item.id).some((d) => d.id === targetId)) return false;
  if (item.type === "file") return folderDepth(map, target) >= 1;
  if (folderDepth(map, item) !== 1) return false;
  return folderDepth(map, target) === 0 && Boolean(target.folderType) && target.id !== item.parentId;
}

/** Clé de comparaison des noms : « Factures » et « factures » désignent le même élément dans un dossier. */
export const nameKey = (name: string) => name.normalize("NFC").trim().toLowerCase();

/** Vrai si `name` est déjà pris par un autre élément du même dossier (l'interface affiche `errors.duplicateName`). */
export function isDuplicateName(name: string, siblings: string[]): boolean {
  const key = nameKey(name);
  return Boolean(key) && siblings.some((s) => nameKey(s) === key);
}
