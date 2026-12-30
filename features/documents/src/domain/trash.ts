import type { FolderBase } from "./folder-types";
import type { Item } from "./item";

/**
 * Corbeille : « Supprimer » met l'élément de côté (avec son contenu) au lieu de l'effacer.
 * Restaurable pendant TRASH_DAYS jours, puis effacé définitivement (fichiers compris).
 * Une corbeille par espace : celle des documents privés n'est visible que par l'adhérent.
 */
export const TRASH_DAYS = 30;
const DAY = 86_400_000;

/** Un dossier du chemin d'origine, pour pouvoir le recréer si besoin à la restauration. */
export type TrashOrigin = { name: string; folderType?: FolderBase };

/** Élément de la corbeille tel que l'envoie le serveur, avec ce qu'il faut pour l'afficher. */
export type TrashEntry = Item & {
  trashedAt: number;
  /** Nom de la personne qui a supprimé (compte de démonstration). */
  trashedByName: string;
  /** Chemin d'origine (noms des dossiers depuis la racine de l'espace). */
  fromPath: string[];
  /** Pour un dossier : nombre de fichiers et taille totale du contenu. */
  fileCount: number;
  totalSize: number;
  /** Date d'effacement définitif. */
  expiresAt: number;
};

/** Ce qu'a donné une restauration : à sa place, dans un chemin recréé, ou dans « Documents à classer ». */
export type RestoreOutcome = "origin" | "recreated" | "inbox";
export type RestoreResult = { item: Item; outcome: RestoreOutcome; locationName: string; restored: string[] };

export const expiresAt = (trashedAt: number) => trashedAt + TRASH_DAYS * DAY;
export const daysLeft = (trashedAt: number, now = Date.now()) =>
  Math.max(0, Math.ceil((expiresAt(trashedAt) - now) / DAY));

/* ---------- historique ---------- */

/**
 * Événement du journal de la corbeille :
 * - trash : mis à la corbeille ; restore : restauré ;
 * - purge : supprimé définitivement (à l'unité, ou en vidant la corbeille si `reason` vaut « empty ») ;
 * - expire : effacé automatiquement après TRASH_DAYS jours.
 */
export type TrashAction = "trash" | "restore" | "purge" | "expire";

export type TrashEvent = {
  id: string;
  at: number;
  action: TrashAction;
  itemId: string;
  name: string;
  itemType: "file" | "folder";
  mime: string;
  space: "shared" | "private";
  /** Compte à l'origine de l'action (absent pour l'effacement automatique). */
  by?: string;
  byName?: string;
  /** Chemin d'origine (noms des dossiers depuis la racine de l'espace). */
  fromPath: string[];
  /** Restauration : dossier d'arrivée et cas rencontré. */
  location?: string;
  outcome?: RestoreOutcome;
  /** Nombre de fichiers concernés (le fichier lui-même, ou le contenu d'un dossier). */
  fileCount: number;
  reason?: "empty";
};
