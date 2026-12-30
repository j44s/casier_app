/**
 * Préférences d'affichage de la messagerie.
 * Les positions sont logiques (début / fin de ligne) : en lecture de droite à gauche, tout est inversé.
 * Le sens de lecture n'est pas un réglage : il suit la langue du navigateur (`directionOf`).
 */
export type MessageLayout = "split" | "start";
export type ReadingDirection = "ltr" | "rtl";

export type MessageriePreferences = {
  /** « split » : vos messages en fin de ligne, ceux de l'interlocuteur en début ; « start » : tous en début de ligne. */
  layout: MessageLayout;
};

export const DEFAULT_PREFERENCES: MessageriePreferences = { layout: "split" };

/** Préférences enregistrées : seules les clés connues sont reprises (un ancien réglage « direction » est ignoré). */
export const parsePreferences = (stored: unknown): MessageriePreferences => ({
  layout: (stored as Partial<MessageriePreferences> | null)?.layout === "start" ? "start" : DEFAULT_PREFERENCES.layout,
});

/* ---------- sens de lecture, d'après la langue ---------- */

/** Langues écrites de droite à gauche, si le navigateur ne sait pas le dire lui-même. */
const RTL_LANGUAGES = ["ar", "he", "fa", "ur", "ps", "sd", "ug", "yi", "dv", "ckb", "syr"];

type LocaleWithTextInfo = Intl.Locale & {
  getTextInfo?: () => { direction?: string };
  textInfo?: { direction?: string };
};

/** Sens de lecture d'une langue (« ar-MA » → rtl, « fr-FR » → ltr). */
export function directionOf(language: string): ReadingDirection {
  try {
    const locale = new Intl.Locale(language) as LocaleWithTextInfo;
    const info = locale.getTextInfo?.() ?? locale.textInfo;
    if (info?.direction) return info.direction === "rtl" ? "rtl" : "ltr";
  } catch {}
  return RTL_LANGUAGES.includes(language.toLowerCase().split("-")[0]!) ? "rtl" : "ltr";
}
