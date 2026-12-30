"use client";

import { PenSquare } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { useCurrentCompany } from "@casier/account/lib/current-company";
import { useServices } from "@casier/account/lib/access-store";
import { Button } from "@casier/ui/components/button";
import { PageStack } from "@casier/ui/components/page-stack";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { useMessagerie } from "../application/use-messagerie";
import { type Filter, Inbox } from "./inbox";
import { NewConversationDialog } from "./new-conversation-dialog";

/**
 * Messagerie instantanée avec le cabinet : liste des conversations à gauche (toutes / non lues, recherche),
 * fil de la conversation ouverte à droite. La conversation ouverte est dans l'adresse (`?conversation=`).
 * Sur mobile, la liste et le fil s'affichent l'un après l'autre.
 */
export function MessagerieApp() {
  const { t } = useTranslation("messagerie");
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const selectedId = params.get("conversation");
  // Espace entreprise : seulement les conversations de l'entreprise ouverte (barre latérale).
  const company = useCurrentCompany();
  const { conversations, unreadCount, typing, create } = useMessagerie({ companyId: company.id });
  const filter: Filter = params.get("filtre") === "non-lues" ? "unread" : "all";
  const [newOpen, setNewOpen] = useState(false);
  const canWrite = useServices().can("messagerie", "create");

  /** Conversation ouverte et filtre sont dans l'adresse (`?conversation=…&filtre=non-lues`). */
  const go = (id: string | null, f: Filter) => {
    const sp = new URLSearchParams();
    if (id) sp.set("conversation", id);
    if (f === "unread") sp.set("filtre", "non-lues");
    router.replace(sp.size ? `${pathname}?${sp}` : pathname, { scroll: false });
  };
  const select = (id: string | null) => go(id, filter);
  const setFilter = (f: Filter) => go(selectedId, f);

  return (
    <PageStack className="h-[calc(100svh-4.5rem)] min-h-[480px] gap-0 pt-6 pb-4">
      {/* Contenu centré dans le conteneur de page, comme les autres écrans. */}
      <div className="flex min-h-0 page-container flex-1 flex-col gap-4">
        <h1 className="sr-only">{t("title")}</h1>

        <Inbox
          conversations={conversations}
          unreadCount={unreadCount}
          typing={typing}
          selectedId={selectedId}
          onSelect={select}
          filter={filter}
          onFilterChange={setFilter}
          action={
            canWrite && (
              // Écran large seulement ; sur tablette et mobile, bouton flottant (plus bas).
              <Button className="hidden lg:inline-flex" onClick={() => setNewOpen(true)}>
                <PenSquare /> {t("newConversation.button")}
              </Button>
            )
          }
          emptyHint={canWrite ? t("newConversation.emptyHint") : undefined}
        />
      </div>

      {/* Tablette et mobile : bouton flottant en bas à droite, masqué pendant la lecture d'une conversation. */}
      {canWrite && !selectedId && (
        <Button
          size="icon-lg"
          aria-label={t("newConversation.button")}
          title={t("newConversation.button")}
          onClick={() => setNewOpen(true)}
          className="fixed right-5 bottom-5 z-20 size-14 rounded-full shadow-lg lg:hidden [&_svg:not([class*='size-'])]:size-5"
        >
          <PenSquare />
        </Button>
      )}

      <NewConversationDialog
        open={newOpen}
        onOpenChange={setNewOpen}
        onCreate={(contactId, subject, text) => select(create(contactId, company.id, subject, text))}
      />
    </PageStack>
  );
}
