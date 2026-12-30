import { intlLocale, type Locale, translator } from "@casier/core/i18n";
import { PREVIEW_COLORS, type PreviewKind, previewKind } from "@casier/preview/domain/file";

import type { Item } from "./item";

export { extension, formatBytes } from "@casier/preview/domain/file";

/** Date d'un élément de l'explorateur : « Aujourd’hui, 14:05 », sinon « 7 déc. » (+ année si autre), dans `locale`. */
export function formatDate(t: number, locale: Locale): string {
  const d = new Date(t);
  const now = new Date();
  const intl = intlLocale(locale);
  if (d.toDateString() === now.toDateString()) {
    const time = d.toLocaleTimeString(intl, { hour: "2-digit", minute: "2-digit" });
    return translator(locale)("dates.todayAt", { time });
  }
  return d.toLocaleDateString(intl, {
    day: "numeric",
    month: "short",
    year: d.getFullYear() === now.getFullYear() ? undefined : "numeric",
  });
}

/** Famille d'un élément : dossier, ou famille d'aperçu d'un fichier (@casier/preview). */
type FileKind = "folder" | PreviewKind;

export function fileKind(item: Item): FileKind {
  return item.type === "folder" ? "folder" : previewKind(item);
}

export const KIND_COLORS: Record<FileKind, string> = { folder: "var(--folder)", ...PREVIEW_COLORS };
