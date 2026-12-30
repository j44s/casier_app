/* Fichier généré par scripts/i18n.mjs (npm run i18n) à partir de fr.json et en.json : ne pas modifier. */
import en from "./en.json";
import fr from "./fr.json";

export const namespace = "donnees-personnelles";
export const resources = { fr, en };

declare module "i18next" {
  interface ResourceNamespaceMap {
    "donnees-personnelles": {
      page: {
        title: "Données personnelles";
        description: "Exercez vos droits sur vos données (RGPD) : récupérer l’ensemble de votre dossier, ou en demander l’effacement.";
      };
      export: {
        title: "Télécharger mes données";
        description: "Récupérez l’ensemble de votre dossier dans une archive ZIP : votre compte, vos préférences et données de l’application (profil, notifications, messagerie, droits…) et tous vos documents, avec leur arborescence.";
        excluded: "Par sécurité, le trousseau (mots de passe et code) et les codes de secours de la double authentification ne sont pas inclus.";
        preparing: "Préparation de l’archive…";
        download: "Télécharger (ZIP)";
        ready: "Vos données sont prêtes";
        files_one: "{{count}} fichier";
        files_other: "{{count}} fichiers";
        skipped_one: "{{count}} non récupéré";
        skipped_other: "{{count}} non récupérés";
        failed: "L’export a échoué";
        steps: {
          preparing: "Préparation…";
          account: "Compte et profil…";
          listing: "Liste des documents…";
          documents: "Documents : {{file}}…";
          archiving: "Création de l’archive…";
        };
      };
      readme: {
        title: "Export de vos données personnelles — Casier";
        account: "Compte : {{name}} <{{email}}>";
        date: "Date de l'export : {{date}}";
        contents: "Contenu :";
        accountFolder: "- compte/        votre compte (sans mot de passe)";
        dataFolder: "- donnees/       vos préférences et données de l'application (profil, notifications, messagerie, droits…)";
        documentsFolder: "- documents/     vos documents ({{count}}), avec leur arborescence, et index.json";
        excluded: "Par sécurité, le trousseau (mots de passe et code) et les codes de secours de la double authentification ne sont pas exportés.";
        skipped: "Fichiers non récupérés : {{files}}";
      };
      erasure: {
        title: "Droit à l’oubli";
        description: "Demandez l’effacement de votre compte et de vos données personnelles. Votre cabinet traite la demande sous {{days}} jours ; certaines pièces comptables peuvent devoir être conservées pendant la durée légale.";
        sentOn: "Demande envoyée le {{date}}";
        deadline: "Elle sera traitée au plus tard le {{date}}. Vous pouvez l’annuler d’ici là.";
        reason: "« {{reason}} »";
        cancel: "Annuler la demande";
        cancelled: "Demande d’effacement annulée";
        request: "Demander l’effacement de mon compte";
        sent: "Demande d’effacement envoyée";
        sentHint: "Votre cabinet la traitera sous {{days}} jours.";
        dialogTitle: "Demander l’effacement de votre compte ?";
        dialogDescription: "Une fois traitée, vous n’aurez plus accès à Casier et vos données personnelles seront effacées. Pensez à télécharger vos données avant.";
        reasonLabel: "Motif (facultatif)";
        confirmBefore: "Pour confirmer, saisissez";
        confirmWord: "SUPPRIMER";
        submit: "Envoyer la demande";
      };
    };
  }
}
