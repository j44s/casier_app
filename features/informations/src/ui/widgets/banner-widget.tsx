"use client";

import { ChevronRight } from "lucide-react";

import { useTranslation } from "@casier/ui/hooks/use-i18n";
// Déclare l'espace de noms du paquet à l'application, qui affiche ce bloc sur l'accueil.
import type {} from "../../i18n/messages";

/** Bloc de l'accueil : bannière vers la documentation du paiement des factures fournisseurs sur mobile. */
export function BannerWidget() {
  const { t } = useTranslation("informations");
  return (
    <a
      href="https://nexcer.readme.io/docs/payer-vos-factures-sur-mobile"
      target="_blank"
      rel="noopener noreferrer"
      className="group bg-primary/12 hover:bg-primary/16 flex h-full items-center gap-6 rounded-xl px-6 py-6 transition-colors sm:px-8"
    >
      <div className="min-w-0 flex-1">
        <p className="text-xl font-bold tracking-tight text-balance sm:text-2xl">{t("widgets.banner.title")}</p>
        <p className="text-muted-foreground mt-2">{t("widgets.banner.text")}</p>
      </div>
      <span className="bg-primary text-primary-foreground grid size-10 shrink-0 place-items-center rounded-full transition-transform group-hover:translate-x-0.5">
        <ChevronRight className="size-5" />
      </span>
    </a>
  );
}
