"use client";

import { FileCheck2 } from "lucide-react";
import { toast } from "sonner";

import { CountCard } from "@casier/ui/custom/count-card";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { useDeliverablesToValidate } from "../../application/use-deliverables-to-validate";
// Déclare l'espace de noms du paquet à l'application, qui affiche ce widget sur l'accueil.
import type {} from "../../i18n/messages";

/** Widget de l'accueil « Livrables à valider ». */
export function DeliverablesToValidateWidget() {
  const { t } = useTranslation("livrables");
  return (
    <CountCard
      icon={FileCheck2}
      count={useDeliverablesToValidate()}
      label={t("widgets.deliverablesToValidate.title")}
      // Écran des livrables pas encore développé : un message plutôt qu'un lien.
      onClick={() => toast.info(t("widgets.deliverablesToValidate.soon"), { id: "livrables-bientot" })}
    />
  );
}
