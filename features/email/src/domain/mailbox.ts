/*
 * Opérations sur une boîte e-mail : fonctions pures qui renvoient une nouvelle boîte, sans rien enregistrer.
 * L'application les applique au store ; une API pourrait faire les mêmes calculs côté serveur.
 */
import type { Email, FolderId, Person } from "./email";
import { applyRules, type EmailSettings } from "./settings";

/** Boîte d'un compte : ses messages et le nombre de messages déjà « reçus » par la relève simulée. */
export type Mailbox = { emails: Email[]; received: number };

export type Draft = { to: Person[]; subject: string; body: string };

/** Message qui arrive (avant identifiant, date et tri). */
export type Incoming = Omit<Email, "id" | "at" | "to" | "folder" | "read" | "starred" | "labels">;

export const EMPTY_MAILBOX: Mailbox = { emails: [], received: 0 };

const byDate = (a: Email, b: Email) => b.at.localeCompare(a.at);

/** Ajoute des messages et garde la boîte triée, plus récents d'abord. */
export const addEmails = (box: Mailbox, ...list: Email[]): Mailbox => ({
  ...box,
  emails: [...list, ...box.emails].sort(byDate),
});

/** Modifie les messages dont l'identifiant est dans `ids`. */
export function updateEmails(box: Mailbox, ids: readonly string[], fn: (e: Email) => Email): Mailbox {
  const set = new Set(ids);
  return { ...box, emails: box.emails.map((e) => (set.has(e.id) ? fn(e) : e)) };
}

export function removeEmails(box: Mailbox, ids: readonly string[]): Mailbox {
  const set = new Set(ids);
  return { ...box, emails: box.emails.filter((e) => !set.has(e.id)) };
}

export const toggleLabel = (e: Email, labelId: string, on: boolean): Email => ({
  ...e,
  labels: on ? [...new Set([...e.labels, labelId])] : e.labels.filter((l) => l !== labelId),
});

export const moveTo = (folder: FolderId) => (e: Email) => ({ ...e, folder });

/** Message envoyé, rangé dans « Envoyés ». */
const outgoing = (me: Person, to: Person[], subject: string, body: string, at: Date, id: string): Email => ({
  id,
  folder: "sent",
  from: me,
  to,
  subject,
  body,
  at: at.toISOString(),
  read: true,
  starred: false,
  labels: [],
  attachments: [],
});

/** Message rédigé ; l'objet par défaut (« (Sans objet) ») est donné par l'interface, dans sa langue. */
export const fromDraft = (me: Person, draft: Draft, at: Date, id: string) =>
  outgoing(me, draft.to, draft.subject.trim(), draft.body, at, id);

/**
 * Réception d'un message : il est trié par les règles, puis la réponse automatique part si elle est active
 * (jamais pour un indésirable). Renvoie le message tel qu'il a été rangé et les réponses envoyées.
 */
export function receive(
  incoming: Incoming,
  me: Person,
  settings: EmailSettings,
  now: Date,
  newId: () => string,
): { email: Email; replies: Email[] } {
  const email = applyRules(
    {
      ...incoming,
      id: newId(),
      folder: "inbox",
      to: [me],
      at: now.toISOString(),
      read: false,
      starred: false,
      labels: [],
    },
    settings,
  );
  const { autoReply } = settings;
  const replies =
    autoReply.enabled && email.folder !== "spam"
      ? [
          outgoing(
            me,
            [email.from],
            autoReply.subject.trim() || `Re: ${email.subject}`,
            autoReply.message,
            new Date(now.getTime() + 1000),
            newId(),
          ),
        ]
      : [];
  return { email, replies };
}

/** Applique les règles à tous les messages ; renvoie la boîte et le nombre de messages modifiés. */
export function applyRulesToAll(box: Mailbox, settings: EmailSettings): { box: Mailbox; changed: number } {
  let changed = 0;
  const emails = box.emails.map((e) => {
    const next = applyRules(e, settings);
    if (JSON.stringify(next) !== JSON.stringify(e)) changed++;
    return next;
  });
  return { box: { ...box, emails }, changed };
}

export const unreadInInbox = (emails: Email[]) => emails.filter((e) => e.folder === "inbox" && !e.read).length;
