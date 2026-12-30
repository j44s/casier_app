import i18next from "i18next";

import * as common from "./i18n/messages";

/**
 * Internationalisation (ADR 0009), sans React : i18next, langues, formats.
 *
 * Les textes sont dans des fichiers JSON, un dossier `i18n/` par paquet (`fr.json`, la source, et `en.json`) :
 * - ici, `src/i18n/` : espace de noms « common », les textes communs à tout le projet (actions, dates, rôles, services,
 *   composants partagés de @casier/ui…) ;
 * - `features/<écran>/src/i18n/` : espace de noms « <écran> » ; `app/src/i18n/` : « shell ».
 * `npm run i18n` (scripts/i18n.mjs) vérifie que l'anglais a les mêmes clés et variables que le français, et génère
 * le `messages.ts` de chaque dossier (textes typés : une clé ou une variable `{{…}}` inconnue ne compile pas) et le
 * registre de l'application.
 *
 *   { "files_one": "{{count}} fichier", "files_other": "{{count}} fichiers" }   → t("files", { count: 3 })
 *
 * Côté React : `useTranslation("<écran>")` de @casier/ui/hooks/use-i18n. Ailleurs : `translator(locale)`.
 */

export const LOCALES = ["fr", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "fr";

export const isLocale = (value: unknown): value is Locale => LOCALES.includes(value as Locale);

/** Nom de chaque langue, dans cette langue (sélecteur de langue). */
export const LOCALE_NAMES: Record<Locale, string> = { fr: "Français", en: "English" };

/** Locale complète pour `Intl` et `toLocale…String` : dates à l'européenne en anglais aussi (jj/mm/aaaa). */
const INTL: Record<Locale, string> = { fr: "fr-FR", en: "en-GB" };
export const intlLocale = (locale: Locale) => INTL[locale];

declare module "i18next" {
  interface CustomTypeOptions {
    defaultNS: "common";
  }
}

/**
 * Instance unique, partagée par le navigateur et le serveur. Chargée tout de suite (textes en mémoire, pas de
 * chargement réseau) ; la langue n'y est pas fixée : chaque appel donne la sienne (`translator(locale)`, ou la langue
 * du profil côté React), si bien que deux requêtes du serveur ne se gênent pas.
 */
export const i18n = i18next.createInstance();
void i18n.init({
  lng: DEFAULT_LOCALE,
  fallbackLng: DEFAULT_LOCALE,
  supportedLngs: LOCALES,
  ns: [common.namespace],
  defaultNS: common.namespace,
  resources: Object.fromEntries(LOCALES.map((l) => [l, { [common.namespace]: common.resources[l] }])),
  // React échappe déjà les textes affichés.
  interpolation: { escapeValue: false },
  initAsync: false,
});

/** Ajoute l'espace de noms d'un paquet (registre généré de l'application, `app/src/i18n/registry.ts`). */
export function addNamespace(namespace: string, resources: Record<Locale, object>) {
  for (const locale of LOCALES) i18n.addResourceBundle(locale, namespace, resources[locale], true, true);
}

/** Textes communs dans une langue donnée, hors de React : `translator("en")("actions.save")`. */
export const translator = (locale: Locale) => i18n.getFixedT(locale, common.namespace);

/** Énumération : « A, B et C » / « A, B and C ». */
export const formatList = (locale: Locale, items: string[]) =>
  new Intl.ListFormat(intlLocale(locale), { style: "long", type: "conjunction" }).format(items);

/** Nombre avec les séparateurs de la langue (« 1 234,5 » / « 1,234.5 »). */
export const formatNumber = (locale: Locale, n: number, options?: Intl.NumberFormatOptions) =>
  new Intl.NumberFormat(intlLocale(locale), options).format(n);
