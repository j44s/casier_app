import type { Item } from "./item";
import { nameKey } from "./tree";

/**
 * Règles du dépôt de documents : formats acceptés, limites, et avertissements. Seuls les fichiers valides sont
 * importés : ni les erreurs (doublon, fichier non conforme, trop volumineux), ni les fichiers à vérifier.
 */

/**
 * Les seuls formats acceptés par le dépôt (le sélecteur laisse tout choisir : le refus se fait à la vérification).
 * `label` : nom du format, le même dans toutes les langues.
 */
export const DEPOSIT_FORMATS = [
  { ext: "pdf", label: "PDF" },
  { ext: "png", label: "PNG" },
  { ext: "xml", label: "XML" },
] as const;

export const MAX_FILE_BYTES = 50 * 1024 * 1024;
/** Limites d'un dépôt : au-delà, un envoi long finit souvent par échouer à mi-chemin. */
export const MAX_FILES = 50;
export const MAX_TOTAL_BYTES = 200 * 1024 * 1024;

const extOf = (name: string) => (name.lastIndexOf(".") > 0 ? name.slice(name.lastIndexOf(".") + 1).toLowerCase() : "");

/**
 * Refus d'un fichier par le dépôt, en identifiant (l'interface le traduit : `deposit.errors.<id>`) :
 * format non accepté, fichier vide, trop volumineux, ou dépôt plein (`totalLimit`, décidé par la liste entière).
 */
export type DepositError = "format" | "empty" | "tooLarge" | "totalLimit";

/** Erreur visible sans lire le fichier (format, taille), ou `undefined`. */
export function depositError(name: string, size: number): DepositError | undefined {
  if (!DEPOSIT_FORMATS.some((f) => f.ext === extOf(name))) return "format";
  if (size === 0) return "empty";
  if (size > MAX_FILE_BYTES) return "tooLarge";
  return undefined;
}

/**
 * Avertissements : le fichier est « à vérifier » et n'est pas importé.
 * - `protected` : PDF protégé par mot de passe (illisible pour l'aperçu, la découpe et le cabinet) ;
 * - `low-resolution`, `dark` : photo trop petite ou trop sombre, souvent illisible (ticket de caisse) ;
 * - `similar` : un fichier du même nom existe déjà avec un autre contenu (nouvelle version, document rescanné).
 */
export type FileWarning = "protected" | "low-resolution" | "dark" | "similar";

/** En dessous (largeur × hauteur), une photo de document est souvent illisible. */
const MIN_PIXELS = 300_000;
/** Luminance moyenne (0 noir – 255 blanc) en dessous de laquelle une photo est trop sombre. */
const MIN_LUMINANCE = 60;

export function imageWarnings(image: { width: number; height: number; luminance: number }): FileWarning[] {
  const out: FileWarning[] = [];
  if (image.width * image.height < MIN_PIXELS) out.push("low-resolution");
  if (image.luminance < MIN_LUMINANCE) out.push("dark");
  return out;
}

/** Fichiers du casier qui portent le même nom mais pas le même contenu (`hash` différent). */
export function similarOf(items: readonly Item[], name: string, hash: string): Item[] {
  const key = nameKey(name);
  return items.filter((it) => it.type === "file" && !it.trashedAt && it.hash !== hash && nameKey(it.name) === key);
}
