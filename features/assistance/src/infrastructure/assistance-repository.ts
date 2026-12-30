/*
 * Persistance de l'assistance (maquette) : paramètres enregistrés dans le navigateur, envois simulés.
 * Seul fichier à remplacer pour brancher une vraie API (voir README, « Migration »).
 */
import { createLocalStore } from "@casier/core/store";

import { type AssistanceSettings, DEFAULT_ASSISTANCE, withDefaults } from "../domain/assistance";
import type { Contact } from "../domain/support";
import { CONTACTS } from "./demo-data";

/** Paramètres d'assistance par environnement, complétés par les valeurs par défaut. */
export const settingsStore = createLocalStore<AssistanceSettings>({
  key: "casier.assistance",
  initial: DEFAULT_ASSISTANCE,
  parse: (stored) => withDefaults(stored as Partial<AssistanceSettings>),
});

/** Envoi simulé d'une demande à l'assistance : délai réseau seulement. */
export const sendToAssistance = () => new Promise((r) => setTimeout(r, 600));

/** Carnet d'adresses proposé à la saisie des destinataires. */
export const contacts = (): Contact[] => CONTACTS;
