import { foldText } from "@casier/core/text";

import { DEPOSIT_FORMATS } from "./import-rules";
import type { Item } from "./item";
import { spaceOf } from "./private-folder";
import { type ItemMap, pathTo } from "./tree";

/** Types proposés par la recherche : les seuls formats acceptés par le dépôt (PDF, PNG, XML). */
export type SearchType = (typeof DEPOSIT_FORMATS)[number]["ext"];

/** Fichier trouvable par la recherche, avec le nom des dossiers qui le contiennent (de la racine au parent). */
export type SearchEntry = { item: Item; folders: string[] };

export function searchTypeOf(name: string): SearchType | null {
  const dot = name.lastIndexOf(".");
  const ext = dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
  return DEPOSIT_FORMATS.find((f) => f.ext === ext)?.ext ?? null;
}

/**
 * Fichiers du casier proposés par la recherche : hors corbeille (eux ou un dossier parent), d'un format accepté, et de
 * l'espace privé seulement si `seePrivate`. Du plus récent au plus ancien.
 */
export function searchEntries(items: Item[], map: ItemMap, seePrivate: boolean): SearchEntry[] {
  const out: SearchEntry[] = [];
  for (const item of items) {
    if (item.type !== "file" || item.trashedAt || !searchTypeOf(item.name)) continue;
    if (!seePrivate && spaceOf(item) === "private") continue;
    const path = pathTo(map, item.parentId);
    if (path.some((f) => f.trashedAt)) continue;
    out.push({ item, folders: path.map((f) => f.name) });
  }
  return out.sort((a, b) => b.item.updatedAt - a.item.updatedAt);
}

const wordsOf = (query: string) => foldText(query).split(/\s+/).filter(Boolean);

/** Fichiers dont le nom ou les dossiers contiennent tous les mots de `query` (sans accents ni majuscules). */
export function matchEntries(entries: SearchEntry[], query: string): SearchEntry[] {
  const words = wordsOf(query);
  return entries.filter((e) => {
    const haystack = foldText(`${e.item.name} ${e.folders.join(" ")}`);
    return words.every((w) => haystack.includes(w));
  });
}

/** Premier mot d'un nom de fichier, s'il est fait de lettres (« Facture », « Relevé ») ; sinon `null`. */
function leadingWord(name: string): string | null {
  const base = name.replace(/\.[^.]+$/, "");
  const word = base.split(/[\s_\-–.]+/)[0] ?? "";
  return /^\p{L}{4,}$/u.test(word) ? word : null;
}

/** Compte les occurrences par clé repliée, en gardant la première graphie rencontrée. */
function tally(values: (string | null | undefined)[]) {
  const counts = new Map<string, { label: string; count: number }>();
  for (const v of values) {
    if (!v) continue;
    const key = foldText(v);
    const entry = counts.get(key);
    if (entry) entry.count++;
    else counts.set(key, { label: v, count: 1 });
  }
  return [...counts.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "fr"));
}

/**
 * Recherches suggérées d'après les fichiers déjà déposés : les mots qui ouvrent le plus de noms de fichiers
 * (« Facture », « Relevé », « Ticket »…), puis les tiers qui ont le plus de fichiers (dossier sous une base :
 * « Clients / Atelier Morel / … »). Seulement ce qui revient au moins deux fois, `max` au plus.
 */
export function searchSuggestions(entries: SearchEntry[], max = 5): string[] {
  const words = tally(entries.map((e) => leadingWord(e.item.name))).filter((w) => w.count > 1);
  const tiers = tally(entries.map((e) => (e.folders.length >= 3 ? e.folders[1] : null))).filter((w) => w.count > 1);
  // Deux places pour les tiers ; s'il en manque, les mots les prennent (et inversement).
  const pickedWords = words.slice(0, max - Math.min(tiers.length, 2));
  const pickedTiers = tiers.slice(0, max - pickedWords.length);
  return [...pickedWords, ...pickedTiers].map((w) => w.label);
}
