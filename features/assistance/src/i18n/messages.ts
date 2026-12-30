/* Fichier généré par scripts/i18n.mjs (npm run i18n) à partir de fr.json et en.json : ne pas modifier. */
import en from "./en.json";
import fr from "./fr.json";

export const namespace = "assistance";
export const resources = { fr, en };

declare module "i18next" {
  interface ResourceNamespaceMap {
    assistance: {
      title: "Assistance";
      settings: {
        currentEnvironment: "Environnement actuel";
        recipients: "Destinataires";
        recipientsMissing: "Ajoutez au moins une adresse.";
        subjectPrefix: "Préfixe de l’objet";
        attachContext: "Joindre le contexte (utilisateur, entreprise, page)";
        helpText: "Texte sous le message";
        helpTextPlaceholder: "Ex. : Notre équipe vous répond sous 24 h ouvrées.";
        helpTextHint: "Affiché sous la zone de message de la fenêtre « Assistance ». Laissez vide pour ne rien afficher.";
        restoreDefaults: "Rétablir les valeurs par défaut";
        missingFor: "Il manque des destinataires pour : {{environments}}.";
        saved: "Paramètres d’assistance enregistrés";
      };
      dialog: {
        title: "Assistance";
        sentTo: "Envoyé à l’assistance {{environment}} ({{recipients}})";
        notConfigured: "Aucune adresse d’assistance n’est paramétrée pour l’environnement {{environment}}.";
        message: "Votre message";
        messagePlaceholder: "Décrivez votre demande…";
        tooShort: "Votre message doit faire au moins {{min}} caractères.";
        configure: "Paramétrer l’assistance";
        sent: "Message envoyé à l’assistance";
      };
      send: {
        send: "Envoyer";
        sending: "Envoi…";
      };
      support: {
        title: "Aide et support";
        description: "Décrivez votre problème : nous vous répondrons à {{email}}.";
        recipients: "Destinataires";
        recipientsHint: "Validez chaque adresse avec Entrée, une virgule ou un espace.";
        recipientsMissing: "Ajoutez au moins un destinataire.";
        problem: "Type de problème";
        problemMissing: "Choisissez le type de problème.";
        description_label: "Description";
        descriptionTooShort: "Décrivez le problème en {{min}} caractères minimum.";
        counter: "{{length}} / {{min}} min.";
        descriptionPlaceholder: "Choisissez d’abord un type de problème, puis décrivez-le ici.";
        sent: "Demande envoyée";
        sentTo_one: "Envoyée à {{count}} destinataire.";
        sentTo_other: "Envoyée à {{count}} destinataires.";
      };
      problems: {
        connexion: {
          label: "Problème de connexion";
          hint: "Ex. : mot de passe refusé, environnement inaccessible…";
        };
        import: {
          label: "Import de fichiers";
          hint: "Ex. : l’import échoue à 50 %, format de fichier refusé…";
        };
        introuvable: {
          label: "Document introuvable";
          hint: "Ex. : un fichier a disparu d’un dossier…";
        };
        acces: {
          label: "Droits d’accès";
          hint: "Ex. : je n’ai pas accès aux documents d’une entreprise…";
        };
        lenteur: {
          label: "Lenteurs";
          hint: "Ex. : les dossiers mettent longtemps à s’afficher…";
        };
        autre: {
          label: "Autre";
          hint: "Décrivez votre problème le plus précisément possible.";
        };
      };
    };
  }
}
