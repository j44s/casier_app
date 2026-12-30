import type { FolderBase } from "./folder-types";
import { extension, fileKind } from "./format";
import type { Item } from "./item";

/** Présentations de l'explorateur. */
const FINDER_VIEWS = ["icons", "columns"] as const;
export type FinderView = (typeof FINDER_VIEWS)[number];
export const DEFAULT_FINDER_VIEW: FinderView = "icons";
export const isFinderView = (v: unknown): v is FinderView => FINDER_VIEWS.includes(v as FinderView);

export type SortKey = "name" | "updatedAt" | "size" | "kind";
export interface Sort {
  key: SortKey;
  desc: boolean;
}

/** Clés de tri, dans l'ordre du menu (libellés : `sort.<clé>` de l'espace « documents »). */
export const SORT_KEYS: readonly SortKey[] = ["name", "kind", "updatedAt", "size"];

/**
 * Type affiché d'un élément, sous forme d'identifiant (l'interface le traduit : `kinds.<id>`, avec `ext` et la base
 * d'un dossier en contexte) : « Dossier client », « Image PNG », « Document PDF »…
 */
type ItemKind =
  | { id: "folder"; base?: FolderBase }
  | { id: "image" | "video" | "audio" | "text" | "file"; ext: string }
  | { id: "pdf" | "document" };

export function itemKind(item: Item): ItemKind {
  if (item.type === "folder") return item.folderType ? { id: "folder", base: item.folderType } : { id: "folder" };
  const ext = extension(item.name);
  const kind = fileKind(item);
  if (kind === "pdf") return { id: "pdf" };
  if (kind === "image" || kind === "video" || kind === "audio" || kind === "text") return { id: kind, ext };
  return ext ? { id: "file", ext } : { id: "document" };
}

/** Clé de tri par type : regroupe les éléments du même type (même famille, même extension ou même base). */
const kindKey = (item: Item) => {
  const k = itemKind(item);
  return `${k.id}:${"ext" in k ? k.ext : "base" in k ? (k.base ?? "") : ""}`;
};

/** Tri « à la Finder » : les dossiers restent en tête. */
export function sortItems(list: Item[], sort: Sort): Item[] {
  const dir = sort.desc ? -1 : 1;
  const byName = (a: Item, b: Item) => a.name.localeCompare(b.name, "fr", { numeric: true, sensitivity: "base" });
  return [...list].sort((a, b) => {
    if (a.type !== b.type) return a.type === "folder" ? -1 : 1;
    let d = 0;
    if (sort.key === "size") d = a.size - b.size;
    else if (sort.key === "updatedAt") d = a.updatedAt - b.updatedAt;
    else if (sort.key === "kind") d = kindKey(a).localeCompare(kindKey(b));
    return (d || byName(a, b)) * dir;
  });
}
