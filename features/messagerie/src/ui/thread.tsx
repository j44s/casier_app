"use client";

import { ArrowLeft } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { UserAvatar } from "@casier/account/components/user-avatar";
import { fullNameOf, useProfile } from "@casier/account/lib/profile-store";
import { useServices } from "@casier/account/lib/access-store";
import { companyById } from "@casier/core/companies";
import { useItems } from "@casier/documents/application/use-items";
import type { Item } from "@casier/documents/domain/item";
import { DocumentViewer } from "@casier/documents/ui/viewer/document-viewer";
import { Button } from "@casier/ui/components/button";
import { Initials } from "@casier/ui/components/initials";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { clientOf, contactById, useMessagerie } from "../application/use-messagerie";
import { useMessageriePreferences } from "../application/use-messagerie-preferences";
import {
  type Attachment,
  type Conversation,
  type Message,
  type Perspective,
  QUICK_REPLIES,
} from "../domain/conversation";
import { Composer } from "./composer";
import { ContactAvatar } from "./contact-avatar";
import { MessageList } from "./message-list";

/**
 * Fil d'une conversation : en-tête, messages groupés par jour, saisie.
 * - point de vue « client » : vous êtes l'entreprise, face à votre interlocuteur au cabinet ;
 * - point de vue « cabinet » : vous répondez au nom de l'interlocuteur, face au client de l'entreprise.
 */
export function Thread({
  conversation,
  onBack,
  perspective = "client",
}: {
  conversation: Conversation;
  onBack: () => void;
  perspective?: Perspective;
}) {
  const { t } = useTranslation("messagerie");
  const { send, markRead, typing } = useMessagerie({ perspective });
  const { map } = useItems();
  const contact = contactById(conversation.contactId);
  const company = companyById(conversation.companyId);
  const isTyping = typing.has(conversation.id);
  const { preferences } = useMessageriePreferences();
  const { profile } = useProfile();
  const scroller = useRef<HTMLDivElement>(null);
  const [preview, setPreview] = useState<{ items: Item[]; index: number | null }>({ items: [], index: null });

  const messages = conversation.messages;
  const last = messages.at(-1);
  const cabinet = perspective === "cabinet";
  const client = clientOf(conversation.companyId);
  const contactAvatar = contact && <ContactAvatar contact={contact} className="size-8 text-[11px]" />;

  const isMine = (m: Message) => (m.author === "me") !== cabinet;
  const authorOf = (m: Message) =>
    m.author === "me"
      ? cabinet
        ? { name: client, avatar: <Initials name={client} className="ring-0" /> }
        : { name: fullNameOf(profile), avatar: <UserAvatar className="size-8" fallbackClassName="text-[11px]" /> }
      : { name: contact?.name ?? t("inbox.cabinet"), avatar: contactAvatar };
  // Écrire demande la permission « create » du service (messagerie, ou messagerie-cabinet côté cabinet).
  const { can } = useServices();
  const canWrite = can(cabinet ? "messagerie-cabinet" : "messagerie", "create");
  const quickReplies = cabinet
    ? QUICK_REPLIES.cabinet.map((id) => t(`thread.quickReplies.cabinet.${id}`))
    : QUICK_REPLIES.client.map((id) => t(`thread.quickReplies.client.${id}`));
  // L'autre partie attend une réponse : son message est le dernier du fil.
  const awaitingReply = canWrite && last && !isMine(last) && !isTyping;

  // Conversation ouverte : ses messages sont lus, y compris ceux qui arrivent pendant qu'elle est affichée.
  useEffect(() => {
    markRead(conversation.id);
  }, [conversation.id, last?.id, markRead]);

  // Toujours en bas du fil : à l'ouverture, à chaque nouveau message et pendant la saisie du cabinet.
  useLayoutEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
  }, [conversation.id, messages.length, isTyping]);

  const resolve = (a: Attachment) => {
    const item = a.itemId ? map.get(a.itemId) : undefined;
    return item && !item.trashedAt ? item : undefined;
  };

  return (
    <section
      className="flex min-h-0 min-w-0 flex-1 flex-col"
      aria-label={t("thread.label", { subject: conversation.subject })}
    >
      {/* en-tête */}
      <header className="flex items-center gap-3 border-b px-4 py-3">
        <Button variant="ghost" size="icon" className="-ml-2 md:hidden" onClick={onBack} aria-label={t("thread.back")}>
          <ArrowLeft />
        </Button>
        {cabinet ? (
          <Initials name={company?.name ?? client} className="size-10 text-sm ring-0" />
        ) : (
          contact && <ContactAvatar contact={contact} />
        )}
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-semibold">{conversation.subject}</h2>
          <p className="text-muted-foreground truncate text-xs">
            {cabinet
              ? t("thread.cabinetSubtitle", {
                  company: company?.name ?? t("inbox.company"),
                  client,
                  contact: contact?.name ?? t("thread.theCabinet"),
                })
              : `${contact ? `${contact.name} · ${contact.role}` : t("inbox.cabinet")}${company ? ` · ${company.name}` : ""}`}
          </p>
        </div>
      </header>

      {/* messages */}
      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        <MessageList
          messages={messages}
          isMine={isMine}
          authorOf={authorOf}
          typingAvatar={contactAvatar}
          preferences={preferences}
          typing={isTyping}
          resolve={resolve}
          onPreview={(item, all) => setPreview({ items: all, index: all.indexOf(item) })}
        />
      </div>

      {/* réponses rapides, quand l'autre partie attend une réponse */}
      {awaitingReply && (
        <div className="flex gap-2 overflow-x-auto px-4 pb-2" aria-label={t("thread.quickRepliesLabel")}>
          {quickReplies.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => send(conversation.id, r)}
              className="hover:bg-muted hover:border-foreground/25 shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors"
            >
              {r}
            </button>
          ))}
        </div>
      )}

      {canWrite ? (
        <Composer
          key={conversation.id}
          placeholder={cabinet && contact ? t("thread.replyAs", { name: contact.name }) : undefined}
          onSend={(text, attachments) => send(conversation.id, text, attachments)}
        />
      ) : (
        <p className="text-muted-foreground bg-muted/40 border-t px-4 py-3 text-center text-sm">
          {t("thread.readOnly")}
        </p>
      )}

      <DocumentViewer
        items={preview.items}
        index={preview.index}
        onIndexChange={(index) => setPreview((p) => ({ ...p, index }))}
      />
    </section>
  );
}
