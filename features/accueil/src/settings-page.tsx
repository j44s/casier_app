"use client";

import { PageStack } from "@casier/ui/components/page-stack";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { LayoutEditor } from "./ui/layout-editor";

/** Réglage de l'accueil (espace utilisateur) : disposition des blocs, propre à la personne. */
export default function HomeSettingsPage() {
  const { t } = useTranslation(["accueil", "common"]);
  return (
    // Le plan de travail remplit la hauteur restante de l'écran : pas de marge basse de page sous lui.
    <PageStack className="pb-0">
      <div className="page-container flex flex-1 flex-col py-6">
        {/* Pas de titre visible : l'écran est le plan de travail lui-même. */}
        <h1 className="sr-only">{t("settings.title")}</h1>
        <LayoutEditor />
      </div>
    </PageStack>
  );
}
