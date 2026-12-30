/*
 * Fichier à afficher dans l'aperçu, indépendant de l'écran qui l'ouvre (fichiers du casier, pièces jointes…). Module
 * pur : aussi importé par le serveur (formatBytes, extension).
 */
import { formatNumber, type Locale } from "@casier/core/i18n";

export interface PreviewFile {
  /** Identifiant stable : le corps de l'aperçu est recréé quand il change. */
  id: string;
  name: string;
  mime: string;
  /** Taille en octets. */
  size: number;
  /** Adresse du contenu, affiché dans la page (images, PDF, vidéo, audio, texte). */
  url: string;
  /** Adresse de téléchargement (sinon `url`). */
  downloadUrl?: string;
  /** Change quand le contenu change (date de modification…) : le texte et le PDF sont alors relus. */
  version?: string | number;
}

/** Famille d'un fichier pour l'aperçu. */
export type PreviewKind = "image" | "video" | "audio" | "pdf" | "text" | "other";

/** Extension en majuscules, quatre lettres au plus (« PDF », « JPEG »), ou "" sans extension. */
export function extension(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot > 0
    ? name
        .slice(dot + 1)
        .slice(0, 4)
        .toUpperCase()
    : "";
}

export function previewKind({ name, mime }: Pick<PreviewFile, "name" | "mime">): PreviewKind {
  const ext = extension(name).toLowerCase();
  if (mime.startsWith("image/") && mime !== "image/svg+xml") return "image";
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("audio/")) return "audio";
  if (mime === "application/pdf" || ext === "pdf") return "pdf";
  if (
    mime.startsWith("text/") ||
    mime === "application/json" ||
    ["md", "txt", "csv", "json", "log", "yml", "yaml"].includes(ext)
  )
    return "text";
  return "other";
}

/** Couleur de l'icône d'un fichier, par famille. */
export const PREVIEW_COLORS: Record<PreviewKind, string> = {
  image: "oklch(0.67 0.2 35)",
  video: "oklch(0.58 0.2 290)",
  audio: "oklch(0.76 0.16 70)",
  pdf: "oklch(0.58 0.22 25)",
  text: "oklch(0.5 0.03 260)",
  other: "oklch(0.7 0.02 260)",
};

/** Unités de taille, par langue (« 1,5 Mo » / « 1.5 MB »). */
const BYTE_UNITS: Record<Locale, string[]> = {
  fr: ["o", "Ko", "Mo", "Go", "To"],
  en: ["B", "KB", "MB", "GB", "TB"],
};

/** Taille lisible dans `locale` : « 0 o », « 820 Ko », « 1,5 Mo » (« 820 KB », « 1.5 MB » en anglais). */
export function formatBytes(bytes: number, locale: Locale): string {
  const units = BYTE_UNITS[locale];
  if (!bytes) return `0 ${units[0]}`;
  let i = 0;
  let n = bytes;
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024;
    i++;
  }
  const digits = i === 0 || n >= 10 ? 0 : 1;
  const value = formatNumber(locale, n, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return `${value} ${units[i]}`;
}
