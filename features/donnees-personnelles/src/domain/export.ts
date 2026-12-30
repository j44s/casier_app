/**
 * Export de toutes les données d'un compte (droit d'accès et à la portabilité, RGPD), en ZIP : règles pures.
 * Le trousseau (mots de passe, code de sécurité) et les codes de secours 2FA sont exclus volontairement : ils ne
 * doivent pas sortir en clair.
 */

/** Étapes de l'export (l'interface les traduit) ; `file` : document en cours, pendant l'étape `documents`. */
type ExportStep = "preparing" | "account" | "listing" | "documents" | "archiving";

export type ExportProgress = { step: ExportStep; file?: string; done: number; total: number };

/** Clés du navigateur exclues : session, secrets (trousseau, codes de secours 2FA), données des autres comptes. */
export function isExportable(key: string, accountId: string) {
  if (!key.startsWith("casier.")) return false;
  if (
    key === "casier.session" ||
    key.startsWith("casier.session.") ||
    key.startsWith("casier.trousseau.") ||
    key.startsWith("casier.2fa.")
  )
    return false;
  if (key.startsWith("casier.profile.")) return key === `casier.profile.${accountId}`;
  return true;
}

/** Nom de fichier sûr dans une archive (pas de « / », de caractères de contrôle…). */
export const safeName = (name: string) =>
  [...name]
    .map((ch) => (ch.charCodeAt(0) < 32 || '\\/:*?"<>|'.includes(ch) ? "_" : ch))
    .join("")
    .trim() || "_";
