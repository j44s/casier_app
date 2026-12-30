/*
 * Persistance de la messagerie (maquette) : tout est enregistré dans le navigateur.
 * Seul fichier à remplacer pour brancher une vraie messagerie (voir README, « Migration ») : les hooks de
 * application/ ne connaissent que l'interface Store et les fonctions ci-dessous.
 */
import { createLocalStore, createMemoryStore } from "@casier/core/store";

import {
  addMessage,
  type Contact,
  type Conversation,
  newMessage,
  readByCabinet,
  updateConversation,
} from "../domain/conversation";
import { DEFAULT_PREFERENCES, type MessageriePreferences, parsePreferences } from "../domain/preferences";
import { autoReply, CLIENTS, CONTACTS, seedConversations } from "./demo-data";

/**
 * Conversations de toutes les entreprises. Vides côté serveur ; au premier accès dans le navigateur, les conversations
 * de démonstration sont créées (dates relatives à maintenant) et enregistrées tout de suite.
 */
export const conversationsStore = createLocalStore<Conversation[]>({
  key: "casier.messagerie.v2",
  initial: [],
  seed: seedConversations,
});

/** Conversations où l'autre partie est « en train d'écrire » (non enregistré). */
export const typingStore = createMemoryStore<ReadonlySet<string>>(new Set());

/** Préférences d'affichage (navigateur, tous comptes). */
export const preferencesStore = createLocalStore<MessageriePreferences>({
  key: "casier.messagerie.preferences",
  initial: DEFAULT_PREFERENCES,
  parse: parsePreferences,
});

/* ---------- réponse simulée du cabinet ---------- */

const replyTimers = new Map<string, number[]>();

function setTyping(id: string, on: boolean) {
  typingStore.set((prev) => {
    const typing = new Set(prev);
    if (on) typing.add(id);
    else typing.delete(id);
    return typing;
  });
}

/**
 * Côté entreprise, chaque envoi déclenche une réponse simulée du cabinet (« en train d'écrire… », puis le message).
 * Relancée à chaque envoi, pour ne répondre qu'une fois à une rafale de messages.
 */
export function scheduleReply(conversationId: string, attachments: number) {
  replyTimers.get(conversationId)?.forEach((t) => window.clearTimeout(t));
  const typingAt = 1200;
  const replyAt = typingAt + 1500 + Math.random() * 1500;
  replyTimers.set(conversationId, [
    window.setTimeout(() => setTyping(conversationId, true), typingAt),
    window.setTimeout(() => {
      replyTimers.delete(conversationId);
      setTyping(conversationId, false);
      const at = new Date().toISOString();
      conversationsStore.set((all) =>
        updateConversation(all, conversationId, (c) =>
          addMessage(
            readByCabinet(c, at),
            newMessage(c.contactId, autoReply(c.contactId, attachments), [], at, crypto.randomUUID()),
          ),
        ),
      );
    }, replyAt),
  ]);
}

/* ---------- annuaire (démonstration) ---------- */

/** Interlocuteurs du cabinet. */
export const contacts = (): Contact[] => CONTACTS;
export const contactById = (id: string) => CONTACTS.find((c) => c.id === id);
/** Interlocuteur côté entreprise (auteur « me » vu du cabinet). */
export const clientOf = (companyId: string) => CLIENTS[companyId] ?? "Client";
