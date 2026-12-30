import type { Item } from "./item";

/**
 * Doublons : deux fichiers sont identiques quand l'empreinte SHA-256 de leur contenu (`Item.hash`, en hexadécimal)
 * est la même, quels que soient leur nom ou leur dossier.
 */

/** Fichiers de la liste (déjà filtrée des éléments à la corbeille) dont le contenu a cette empreinte. */
export function duplicatesOf(items: readonly Item[], hash: string): Item[] {
  return items.filter((it) => it.type === "file" && !it.trashedAt && it.hash === hash);
}
