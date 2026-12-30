import { useStore } from "@casier/ui/hooks/use-store";

import type { AssistanceSettings } from "../domain/assistance";
import { settingsStore } from "../infrastructure/assistance-repository";

const save = (next: AssistanceSettings) => settingsStore.set(next);

/** Paramètres d'assistance de l'utilisateur, et fonction pour les enregistrer. */
export function useAssistanceSettings() {
  return { settings: useStore(settingsStore), save };
}

/** Envoi (simulé) d'une demande à l'assistance ; carnet d'adresses des destinataires. */
export { contacts, sendToAssistance } from "../infrastructure/assistance-repository";
