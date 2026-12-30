"use client";

import { useEffect } from "react";

import { PageStack } from "@casier/ui/components/page-stack";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { EmailSettingsPanel } from "./ui/email-settings-panel";

/** Réglages des e-mails (espace utilisateur) ; la boîte est dans l'espace entreprise. */
export default function EmailSettingsPage() {
  const { t } = useTranslation(["email", "common"]);
  // Lien vers une section (#email-regles…) : on y descend une fois la page affichée.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
  }, []);
  return (
    <PageStack>
      <div className="grid page-container gap-6 py-8">
        <h1 className="sr-only">{t("settingsPage.title")}</h1>
        <EmailSettingsPanel />
      </div>
    </PageStack>
  );
}
