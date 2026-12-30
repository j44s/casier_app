import { isValidEmail } from "@casier/core/validation";

import type { EmailAttachment } from "./activity";

/*
 * Envoi d'un document par email depuis le viewer (onglet « Email », docs/adr/0008). Règles pures, appliquées par le
 * formulaire et revérifiées par le serveur. Les erreurs sont des identifiants : l'interface les traduit.
 */

export const EMAIL_MAX_RECIPIENTS = 20;
export const EMAIL_SUBJECT_MAX = 150;
export const EMAIL_MESSAGE_MAX = 5000;

export interface EmailDraft {
  to: string[];
  subject: string;
  message: string;
  attachment: EmailAttachment;
}

export type EmailError =
  | "noRecipient"
  | "tooManyRecipients"
  | "badRecipient"
  | "noSubject"
  | "subjectTooLong"
  | "messageTooLong";
type EmailErrors = Partial<Record<"to" | "subject" | "message", EmailError>>;

export function validateEmail(d: EmailDraft): EmailErrors {
  const errors: EmailErrors = {};
  if (d.to.length === 0) errors.to = "noRecipient";
  else if (d.to.length > EMAIL_MAX_RECIPIENTS) errors.to = "tooManyRecipients";
  else if (!d.to.every(isValidEmail)) errors.to = "badRecipient";
  if (!d.subject.trim()) errors.subject = "noSubject";
  else if (d.subject.length > EMAIL_SUBJECT_MAX) errors.subject = "subjectTooLong";
  if (d.message.length > EMAIL_MESSAGE_MAX) errors.message = "messageTooLong";
  return errors;
}

/** Brouillon reçu par l'API : forme vérifiée, adresses en minuscules et sans doublon. Lève une erreur si invalide. */
export function parseEmail(raw: unknown): EmailDraft {
  const r = (raw ?? {}) as Partial<Record<keyof EmailDraft, unknown>>;
  const to = Array.isArray(r.to) ? [...new Set(r.to.map((v) => String(v).trim().toLowerCase()))] : [];
  const draft: EmailDraft = {
    to,
    subject: typeof r.subject === "string" ? r.subject.trim() : "",
    message: typeof r.message === "string" ? r.message : "",
    attachment: r.attachment === "link" ? "link" : "file",
  };
  const first = Object.values(validateEmail(draft))[0];
  if (first) throw new Error(first);
  return draft;
}
