/**
 * Fenêtre « Aide et support » : types de problème proposés, dans l'ordre d'affichage. Libellé et exemple de
 * description : `problems.<id>.label` / `.hint` dans `i18n/`.
 */
export const PROBLEMS = ["connexion", "import", "introuvable", "acces", "lenteur", "autre"] as const;

export type Problem = (typeof PROBLEMS)[number];

/** Longueur minimale de la description d'un problème. */
export const MIN_DESCRIPTION = 20;

/** Destinataire proposé par défaut. */
export const DEFAULT_SUPPORT_RECIPIENT = "support@casier.example";

export type Contact = { name: string; email: string };
