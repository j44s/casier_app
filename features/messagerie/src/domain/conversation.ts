/** Messagerie : modèle des conversations et règles pures (non lus, accusés de lecture, nouveaux messages). */

/** Interlocuteur du cabinet. */
export type Contact = { id: string; name: string; role: string; hue: number };

/** Document joint : `itemId` pointe vers un élément de « Fichiers » (aperçu possible). */
export type Attachment = { itemId?: string; name: string; size: number };

export type Message = {
  id: string;
  /** « me » pour l'entreprise (l'utilisateur de l'espace entreprise), sinon l'id du contact du cabinet. */
  author: "me" | string;
  text: string;
  at: string;
  attachments: Attachment[];
  /** Messages de l'entreprise : lus par le cabinet ou non. */
  read?: boolean;
};

export type Conversation = {
  id: string;
  subject: string;
  contactId: string;
  companyId: string;
  messages: Message[];
  /** Côté entreprise : messages du cabinet postérieurs à cette date non lus. */
  lastReadAt: string;
  /** Côté cabinet : messages de l'entreprise postérieurs à cette date non lus. */
  cabinetReadAt: string;
};

/** Point de vue : l'entreprise (espace entreprise) ou le cabinet (collaborateurs, toutes les entreprises). */
export type Perspective = "client" | "cabinet";

export const lastMessage = (c: Conversation) => c.messages.at(-1);

/** Messages non lus, selon le point de vue. */
export const unreadOf = (c: Conversation, perspective: Perspective = "client") =>
  perspective === "client"
    ? c.messages.filter((m) => m.author !== "me" && m.at > c.lastReadAt).length
    : c.messages.filter((m) => m.author === "me" && m.at > c.cabinetReadAt).length;

/** Conversations d'une entreprise (toutes si `companyId` est vide), la plus récente d'abord. */
export const conversationsOf = (all: Conversation[], companyId?: string | null) =>
  all
    .filter((c) => !companyId || c.companyId === companyId)
    .sort((a, b) => (b.messages.at(-1)?.at ?? "").localeCompare(a.messages.at(-1)?.at ?? ""));

/** Réponses rapides proposées quand l'autre partie attend une réponse (textes : `thread.quickReplies.<point de vue>.<id>`). */
export const QUICK_REPLIES = {
  client: ["onIt", "sendToday", "callMe"],
  cabinet: ["received", "lookInto", "sendProof"],
} as const satisfies Record<Perspective, readonly string[]>;

/** Nouveau message ; ceux de l'entreprise portent un accusé de lecture (« Envoyé » au départ). */
export const newMessage = (
  author: string,
  text: string,
  attachments: Attachment[],
  at: string,
  id: string,
): Message => ({
  id,
  author,
  text,
  at,
  attachments,
  ...(author === "me" ? { read: false } : {}),
});

/** Ajoute un message à la fin du fil. */
export const addMessage = (c: Conversation, m: Message): Conversation => ({ ...c, messages: [...c.messages, m] });

/** Le cabinet a lu : les messages de l'entreprise passent à « Lu ». */
export const readByCabinet = (c: Conversation, at: string): Conversation => ({
  ...c,
  cabinetReadAt: at,
  messages: c.messages.map((m) => (m.author === "me" && !m.read ? { ...m, read: true } : m)),
});

/** Conversation lue à la date `at`, selon le point de vue. */
export const markReadBy = (c: Conversation, perspective: Perspective, at: string): Conversation =>
  perspective === "cabinet" ? readByCabinet(c, at) : { ...c, lastReadAt: at };

/** Remplace une conversation par sa version modifiée. */
export const updateConversation = (all: Conversation[], id: string, fn: (c: Conversation) => Conversation) =>
  all.map((c) => (c.id === id ? fn(c) : c));

/** Nouvelle conversation de l'entreprise, ouverte par son premier message (lue de son côté, pas du cabinet). */
export const startConversation = (
  id: string,
  contactId: string,
  companyId: string,
  subject: string,
  first: Message,
): Conversation => ({
  id,
  subject,
  contactId,
  companyId,
  lastReadAt: first.at,
  cabinetReadAt: new Date(0).toISOString(),
  messages: [first],
});
