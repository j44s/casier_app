import { i18n } from "@casier/core/i18n";

import { imageWarnings, type FileWarning } from "../domain/import-rules";
import { hashFile } from "../infrastructure/content-hash";
import { probeFile } from "../infrastructure/file-probe";
import { measureImage } from "../infrastructure/image-quality";
import type {} from "../i18n/messages";

/** Résultat de la vérification d'un fichier avant import. */
export interface Inspection {
  /** Raison du refus (fichier non conforme), ou `undefined`. */
  error?: string;
  /** Empreinte du contenu, comparée au casier pour les doublons ; `null` si indisponible. */
  hash: string | null;
  /** Avertissements trouvés dans le fichier lui-même (« similar » dépend du casier : calculé à l'affichage). */
  warnings: FileWarning[];
}

/**
 * Vérifie un fichier avant import : conformité du contenu, PDF protégé, qualité d'une image, empreinte. Ne lève pas
 * d'erreur : un fichier illisible est simplement refusé.
 */
export async function inspectFile(file: File): Promise<Inspection> {
  // Hors de React : la langue est celle que `LocaleProvider` donne à l'instance.
  const t = i18n.getFixedT(null, "documents");
  const probe = await probeFile(file).catch(() => ({ error: t("errors.unreadable"), protectedPdf: false }));
  if (probe.error) return { error: probe.error, hash: null, warnings: [] };
  const isPng = file.name.toLowerCase().endsWith(".png");
  const [hash, image] = await Promise.all([
    hashFile(file).catch(() => null),
    isPng ? measureImage(file).catch(() => undefined) : Promise.resolve(null),
  ]);
  // Une image PNG qui ne se décode pas (données abîmées malgré une signature correcte) est refusée.
  if (image === undefined) return { error: t("errors.pngUnreadable"), hash: null, warnings: [] };
  return {
    hash,
    warnings: [...(probe.protectedPdf ? (["protected"] as const) : []), ...(image ? imageWarnings(image) : [])],
  };
}
