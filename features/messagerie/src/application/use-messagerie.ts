import { useMemo } from "react";

import { useStore } from "@casier/ui/hooks/use-store";

import {
  addMessage,
  type Attachment,
  conversationsOf,
  type Conversation,
  markReadBy,
  newMessage,
  type Perspective,
  readByCabinet,
  startConversation,
  unreadOf,
  updateConversation,
} from "../domain/conversation";
import { conversationsStore, scheduleReply, typingStore } from "../infrastructure/messagerie-repository";

const patch = (id: string, fn: (c: Conversation) => Conversation) =>
  conversationsStore.set((all) => updateConversation(all, id, fn));

/**
 * Conversations (la plus récente d'abord), nombre de messages non lus, conversations où l'autre partie écrit, et actions.
 * - point de vue « client » (espace entreprise) : `companyId` limite aux conversations de cette entreprise ;
 *   chaque envoi déclenche une réponse simulée du cabinet ;
 * - point de vue « cabinet » (collaborateurs) : toutes les entreprises, sauf si `companyId` est donné ; les réponses
 *   partent au nom de l'interlocuteur de la conversation.
 */
export function useMessagerie({
  perspective = "client",
  companyId,
}: { perspective?: Perspective; companyId?: string | null } = {}) {
  const all = useStore(conversationsStore);
  const typing = useStore(typingStore);

  const conversations = useMemo(() => conversationsOf(all, companyId), [all, companyId]);
  const unreadCount = useMemo(
    () => conversations.reduce((n, c) => n + unreadOf(c, perspective), 0),
    [conversations, perspective],
  );

  const actions = useMemo(
    () => ({
      send(conversationId: string, text: string, attachments: Attachment[] = []) {
        const now = new Date().toISOString();
        if (perspective === "cabinet") {
          // Réponse du cabinet, au nom de l'interlocuteur : l'entreprise la verra comme non lue.
          patch(conversationId, (c) =>
            addMessage(readByCabinet(c, now), newMessage(c.contactId, text, attachments, now, crypto.randomUUID())),
          );
          return;
        }
        patch(conversationId, (c) =>
          addMessage({ ...c, lastReadAt: now }, newMessage("me", text, attachments, now, crypto.randomUUID())),
        );
        scheduleReply(conversationId, attachments.length);
      },
      markRead(conversationId: string) {
        const c = conversationsStore.get().find((x) => x.id === conversationId);
        if (!c || unreadOf(c, perspective) === 0) return;
        patch(conversationId, (x) => markReadBy(x, perspective, new Date().toISOString()));
      },
      /** Nouvelle conversation de l'entreprise, avec son premier message ; renvoie son identifiant. */
      create(contactId: string, company: string, subject: string, text: string, attachments: Attachment[] = []) {
        const id = crypto.randomUUID();
        const first = newMessage("me", text, attachments, new Date().toISOString(), crypto.randomUUID());
        conversationsStore.set((list) => [...list, startConversation(id, contactId, company, subject, first)]);
        scheduleReply(id, attachments.length);
        return id;
      },
    }),
    [perspective],
  );

  return { conversations, unreadCount, typing, ...actions };
}

/** Annuaire : interlocuteurs du cabinet et clients des entreprises. */
export { clientOf, contactById, contacts } from "../infrastructure/messagerie-repository";
