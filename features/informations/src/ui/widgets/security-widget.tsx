"use client";

import { ShieldAlert } from "lucide-react";

import { useTranslation } from "@casier/ui/hooks/use-i18n";
// Déclare l'espace de noms du paquet à l'application, qui affiche ce bloc sur l'accueil.
import type {} from "../../i18n/messages";

/**
 * Widget de l'accueil : rappel de sécurité (le cabinet ne demande jamais paiements ni identifiants).
 * Prend automatiquement la hauteur de son contenu (`autoHeight: true`).
 */
export function SecurityWidget() {
  const { t } = useTranslation("informations");
  return (
    <section
      aria-labelledby="security-title"
      className="flex gap-4 rounded-xl border border-sky-500/30 bg-sky-500/10 p-5"
    >
      <ShieldAlert className="size-10 shrink-0 text-sky-700 dark:text-sky-400" aria-hidden="true" />
      <div className="grid content-start gap-3 text-sm">
        <h2 id="security-title" className="text-lg leading-tight font-bold">
          {t("widgets.security.title")}
        </h2>
        <div>
          <p>{t("widgets.security.intro")}</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5">
            <li>{t("widgets.security.payments")}</li>
            <li>{t("widgets.security.credentials")}</li>
          </ul>
        </div>
        <p>{t("widgets.security.advice")}</p>
        <p className="font-medium">{t("widgets.security.priority")}</p>
      </div>
    </section>
  );
}
