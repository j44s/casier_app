"use client";

import { useRouter } from "next/navigation";

import { PageStack } from "@casier/ui/components/page-stack";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { Mailbox } from "./ui/mailbox";

/**
 * E-mails de l'espace entreprise : dossiers, libellés, filtres, liste et message ouvert.
 * Les réglages (affichage, règles de tri, libellés…) sont dans l'espace utilisateur, page « E-mails ».
 */
export default function EmailPage() {
  const router = useRouter();
  const { t } = useTranslation(["email", "common"]);
  return (
    <PageStack className="h-[calc(100svh-3.5rem)] min-h-[480px] flex-none gap-0 overflow-hidden pt-6 pb-4 md:h-[calc(100svh-4.5rem)]">
      <div className="flex min-h-0 page-container flex-1 flex-col">
        <h1 className="sr-only">{t("common:services.email")}</h1>
        <Mailbox onOpenSettings={(section) => router.push(`/reglages-emails${section ? `#email-${section}` : ""}`)} />
      </div>
    </PageStack>
  );
}
