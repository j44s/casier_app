/** Préférences de notification : canaux, regroupement des types, fréquence des e-mails, valeurs par défaut. */
import { COMPANIES } from "@casier/core/companies";
import { EVENT_TYPES, type EventType } from "./notification";

/** Canaux de notification (libellés traduits dans l'interface : `channels.<canal>`). */
export const CHANNELS = ["app", "email", "mobile"] as const;
export type Channel = (typeof CHANNELS)[number];

/**
 * Regroupement des types d'événements dans le formulaire (titre `groups.<id>`, description de chaque type
 * `events.<type>.description`).
 */
export const EVENT_GROUPS: {
  id: "documents" | "fiscal" | "banque" | "messagerie" | "compte";
  types: EventType[];
}[] = [
  { id: "documents", types: ["depot", "import", "signature"] },
  { id: "fiscal", types: ["echeance", "paie"] },
  { id: "banque", types: ["paiement", "banque", "justificatif"] },
  { id: "messagerie", types: ["message", "message-client", "actualite"] },
  { id: "compte", types: ["partage", "stockage", "securite"] },
];

/** Notifications obligatoires dans l'application (non désactivables). */
const LOCKED: Partial<Record<EventType, Channel[]>> = { securite: ["app", "email"] };
export const isLocked = (type: EventType, channel: Channel) => Boolean(LOCKED[type]?.includes(channel));

/** Fréquences des e-mails (libellés traduits dans l'interface : `preferences.email.frequencies.<id>`). */
export const EMAIL_FREQUENCIES = ["immediate", "daily", "weekly"] as const;
type EmailFrequency = (typeof EMAIL_FREQUENCIES)[number];

export type NotificationPreferences = {
  channels: Record<EventType, Record<Channel, boolean>>;
  emailFrequency: EmailFrequency;
  /** Heure d'envoi des résumés (HH:MM). */
  digestTime: string;
  /** Entreprises suivies (toutes par défaut) ; le compte personnel est toujours suivi. */
  companies: string[];
  /** Pas de notification mobile pendant cette plage horaire. */
  quietHours: { enabled: boolean; from: string; to: string };
};

export const DEFAULT_PREFERENCES: NotificationPreferences = {
  channels: Object.fromEntries(
    EVENT_TYPES.map((t) => [
      t,
      {
        app: true,
        email: t === "signature" || t === "echeance" || t === "securite" || t === "banque",
        mobile: t !== "import",
      },
    ]),
  ) as NotificationPreferences["channels"],
  emailFrequency: "daily",
  digestTime: "08:00",
  companies: COMPANIES.map((c) => c.id),
  quietHours: { enabled: false, from: "20:00", to: "08:00" },
};

/** Préférences enregistrées, complétées par les valeurs par défaut (nouveaux types ajoutés depuis). */
export function parsePreferences(stored: unknown): NotificationPreferences {
  const saved = (stored ?? {}) as Partial<NotificationPreferences>;
  return {
    ...DEFAULT_PREFERENCES,
    ...saved,
    channels: Object.fromEntries(
      EVENT_TYPES.map((t) => [t, { ...DEFAULT_PREFERENCES.channels[t], ...saved.channels?.[t] }]),
    ) as NotificationPreferences["channels"],
  };
}
