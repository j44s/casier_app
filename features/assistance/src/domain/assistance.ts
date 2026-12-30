import { type EnvironmentId, ENVIRONMENTS } from "@casier/core/environments";

/** Paramètres d'envoi à l'assistance, pour un environnement. */
export interface AssistanceTarget {
  /** Adresses qui reçoivent les demandes. */
  recipients: string[];
  /** Préfixe ajouté à l'objet du message, ex. « [PROD] ». */
  subjectPrefix: string;
  /** Joindre automatiquement le contexte : utilisateur, entreprise, page, environnement. */
  attachContext: boolean;
  /** Texte affiché sous la zone de message de la fenêtre « Assistance » (délais, numéro d'urgence…). */
  helpText: string;
}

export type AssistanceSettings = Record<EnvironmentId, AssistanceTarget>;

export const DEFAULT_ASSISTANCE: AssistanceSettings = {
  production: {
    recipients: ["support@casier.example"],
    subjectPrefix: "[PROD]",
    attachContext: true,
    helpText: "Notre équipe vous répond sous 24 h ouvrées. En cas d’urgence bloquante, appelez le 01 00 00 00 00.",
  },
  preproduction: {
    recipients: ["support-preprod@casier.example"],
    subjectPrefix: "[PREPROD]",
    attachContext: true,
    helpText: "Demandes traitées par l’équipe projet, du lundi au vendredi.",
  },
  recette: {
    recipients: ["recette@casier.example"],
    subjectPrefix: "[RECETTE]",
    attachContext: true,
    helpText: "Précisez le scénario de test et le jeu de données utilisé.",
  },
  developpement: { recipients: ["dev@casier.example"], subjectPrefix: "[DEV]", attachContext: false, helpText: "" },
};

/** Complète des paramètres enregistrés (environnements ou champs ajoutés depuis) avec les valeurs par défaut. */
export const withDefaults = (saved: Partial<AssistanceSettings>): AssistanceSettings =>
  Object.fromEntries(
    ENVIRONMENTS.map(({ value }) => [value, { ...DEFAULT_ASSISTANCE[value], ...saved[value] }]),
  ) as AssistanceSettings;

/** Longueur minimale d'une demande envoyée par la fenêtre « Assistance ». */
export const MIN_MESSAGE = 10;
