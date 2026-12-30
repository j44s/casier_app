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
    <PageStack>
      <div className="grid page-container gap-6 py-8">
        <h1 className="sr-only">{t("common:services.email")}</h1>
        <Mailbox onOpenSettings={(section) => router.push(`/reglages-emails${section ? `#email-${section}` : ""}`)} />
      </div>
    </PageStack>
  );
}
