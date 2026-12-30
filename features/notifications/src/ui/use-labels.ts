"use client";

import { useMemo } from "react";

import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { type AppNotification, companyName, type Domain, type EventType } from "../domain/notification";
import type {} from "../i18n/messages";

/** Libellés d'une notification (type, domaine, entreprise) et texte de recherche, dans la langue de l'interface. */
export function useNotificationLabels() {
  const { t } = useTranslation("notifications");
  return useMemo(() => {
    const eventLabel = (type: EventType) => t(`events.${type}.label`);
    const domainLabel = (domain: Domain) => t(`domains.${domain}`);
    const companyLabel = (n: AppNotification) => companyName(n) ?? t("personal");
    /** Texte où chercher : texte, entreprise, type et domaine. */
    const searchText = (n: AppNotification) =>
      `${n.text} ${companyLabel(n)} ${eventLabel(n.type)} ${domainLabel(n.domain)}`;
    return { eventLabel, domainLabel, companyLabel, searchText };
  }, [t]);
}
