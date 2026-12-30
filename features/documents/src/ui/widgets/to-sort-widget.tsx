"use client";

import { FilePen } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";

import { useServices } from "@casier/account/lib/access-store";
import { CountCard } from "@casier/ui/custom/count-card";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { useItems } from "../../application/use-items";
import { INBOX_NAME } from "../../domain/inbox";
// Déclare l'espace de noms « documents » à l'application, qui affiche ce bloc sur l'accueil.
import type {} from "../../i18n/messages";

/** Bloc de l'accueil « Documents à classer » : fichiers en attente dans le dossier du même nom, lien vers lui. */
export function ToSortWidget() {
  const { t } = useTranslation("documents");
  const { can } = useServices();
  const { items, isLoading } = useItems();
  const inbox = useMemo(
    () => items.find((it) => it.type === "folder" && it.parentId === null && it.name === INBOX_NAME && !it.space),
    [items],
  );
  const count = inbox ? items.filter((it) => it.parentId === inbox.id && it.type === "file").length : 0;
  return (
    <CountCard
      icon={FilePen}
      count={isLoading ? null : count}
      label={t("widgets.toSort.title")}
      href={!can("documents") ? undefined : inbox ? `/documents?dossier=${inbox.id}` : "/documents"}
      link={Link}
    />
  );
}
