/*
 * Persistance des e-mails (maquette) : tout est enregistré dans le navigateur.
 * Seul fichier à remplacer pour brancher une vraie messagerie (voir README, « Migration ») : les hooks de
 * application/ ne connaissent que l'interface Store et les fonctions ci-dessous.
 */
import { createLocalStore, storeFamily } from "@casier/core/store";

import type { Person } from "../domain/email";
import { EMPTY_MAILBOX, type Incoming, type Mailbox } from "../domain/mailbox";
import { DEFAULT_SETTINGS, type EmailSettings } from "../domain/settings";
import { CONTACTS, INCOMING, seedEmails } from "./demo-data";

/** Réglages de l'utilisateur, complétés par les valeurs par défaut (nouveaux réglages ajoutés depuis). */
export const settingsStore = createLocalStore<EmailSettings>({
  key: "casier.email.settings",
  initial: DEFAULT_SETTINGS,
  parse: (stored) => ({ ...DEFAULT_SETTINGS, ...(stored as Partial<EmailSettings>) }),
});

/**
 * Boîte d'un compte. Vide côté serveur ; au premier accès dans le navigateur, la boîte de démonstration est créée
 * et enregistrée tout de suite (dates relatives et identifiants stables).
 */
export const mailboxOf = storeFamily((accountId: string, me: Person) =>
  createLocalStore<Mailbox>({
    key: `casier.email.v1.${accountId}`,
    initial: EMPTY_MAILBOX,
    seed: () => ({ emails: seedEmails(me), received: 0 }),
  }),
);

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Envoi simulé : délai réseau seulement. */
export const sendMail = () => wait(700);

/** Relève simulée : renvoie le prochain message de démonstration, après un délai réseau. */
export async function fetchIncoming(alreadyReceived: number): Promise<Incoming> {
  await wait(900);
  return INCOMING[alreadyReceived % INCOMING.length]!;
}

/** Carnet d'adresses proposé à la saisie des destinataires. */
export const contacts = (): Person[] => CONTACTS;
