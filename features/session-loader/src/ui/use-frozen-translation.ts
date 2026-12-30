"use client";

import { useState } from "react";

import type { Locale } from "@casier/core/i18n";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import type {} from "../i18n/messages";

/**
 * Textes des écrans de transition, dans la langue lue au montage : la langue vient du profil, qui change dès que la
 * session s'ouvre ou se ferme (le compte par défaut prend le relais) ; on garde la même langue jusqu'au bout.
 * `lng` : langue déjà figée par un parent (contenu monté plus tard, comme le compte à rebours).
 */
export function useFrozenTranslation(lng?: Locale) {
  const current = useLocale();
  const [locale] = useState<Locale>(lng ?? current);
  const { t } = useTranslation(["session-loader", "common"], { lng: locale });
  return { t, locale };
}
