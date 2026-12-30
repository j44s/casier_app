"use client";

import { createContext, createElement, useContext, useEffect, type ReactNode } from "react";
import { useTranslation as useI18nextTranslation } from "react-i18next";

import { DEFAULT_LOCALE, i18n, type Locale } from "@casier/core/i18n";

/**
 * Langue de l'interface côté React (ADR 0009). L'application la fournit une fois (`LocaleProvider`, d'après le profil)
 * et chaque composant lit ses textes avec `useTranslation` :
 *
 *   const { t } = useTranslation("profil");               // textes de l'écran (features/profil/src/i18n)
 *   t("security.title");  t("favorite.files", { count });
 *   const { t } = useTranslation(["profil", "common"]);   // + textes communs : t("common:actions.save")
 *   const { t } = useTranslation();                       // textes communs seuls : t("actions.save")
 */

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

/** Fournit la langue à toute l'application et la reporte sur `<html lang>` (lecteurs d'écran, césure). */
export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  useEffect(() => {
    document.documentElement.lang = locale;
    void i18n.changeLanguage(locale);
  }, [locale]);
  return createElement(LocaleContext.Provider, { value: locale }, children);
}

/** Langue de l'interface (`fr` ou `en`), pour les formats (`formatRelative(iso, now, locale)`…). */
export const useLocale = () => useContext(LocaleContext);

/**
 * `useTranslation` de react-i18next, branché sur l'instance de @casier/core et sur la langue du profil (pas sur la
 * langue globale d'i18next : le premier rendu est déjà dans la bonne langue). Même signature et même typage.
 */
export const useTranslation = ((ns?: string | string[], options?: object) =>
  // Le typage fin (espaces de noms, clés, variables) est celui de react-i18next, repris tel quel ci-dessous.
  (useI18nextTranslation as (ns?: string | string[], options?: object) => unknown)(ns, {
    i18n,
    lng: useLocale(),
    ...options,
  })) as typeof useI18nextTranslation;
