/* Fichier généré par scripts/i18n.mjs (npm run i18n) à partir de fr.json et en.json : ne pas modifier. */
import en from "./en.json";
import fr from "./fr.json";

export const namespace = "messagerie";
export const resources = { fr, en };

declare module "i18next" {
  interface ResourceNamespaceMap {
    messagerie: {
      title: "Messagerie";
      newConversation: {
        button: "Nouvelle conversation";
        emptyHint: "Ou démarrez-en une nouvelle avec votre cabinet.";
        description: "Votre message est envoyé à votre interlocuteur au cabinet.";
        recipient: "Destinataire";
        subject: "Objet";
        subjectPlaceholder: "Ex. : Question sur ma TVA";
        message: "Message";
        send: "Envoyer";
      };
      inbox: {
        conversations: "Conversations";
        all: "Toutes";
        unread: "Non lues";
        search: "Rechercher dans les messages";
        noMatch: "Aucune conversation trouvée";
        noUnread: "Aucun message non lu";
        empty: "Aucune conversation";
        selectPrompt: "Sélectionnez une conversation pour afficher les messages";
        you: "Vous : {{text}}";
        from: "{{name}} : {{text}}";
        attachment: "Pièce jointe";
        company: "Entreprise";
        cabinet: "Cabinet";
        typing: "En train d’écrire…";
      };
      thread: {
        label: "Conversation : {{subject}}";
        back: "Retour aux conversations";
        cabinetSubtitle: "{{company}} · {{client}} · suivi par {{contact}}";
        theCabinet: "le cabinet";
        quickRepliesLabel: "Réponses rapides";
        replyAs: "Répondre au nom de {{name}}…";
        readOnly: "Lecture seule : vous n’avez pas le droit d’écrire dans cette messagerie.";
        quickReplies: {
          client: {
            onIt: "Merci, je m’en occupe.";
            sendToday: "Je vous envoie ça aujourd’hui.";
            callMe: "Pouvez-vous m’appeler ?";
          };
          cabinet: {
            received: "Bien reçu, merci !";
            lookInto: "Je regarde et reviens vers vous.";
            sendProof: "Pouvez-vous m’envoyer le justificatif ?";
          };
        };
      };
      messages: {
        unavailable: "Fichier indisponible";
        read: "Lu";
        sent: "Envoyé";
        typing: "En train d’écrire";
      };
      composer: {
        placeholder: "Écrire un message…";
        attachments: "Pièces jointes";
        uploading: "Import en cours";
        removeAttachment: "Retirer {{name}}";
        attach: "Joindre un fichier";
        fromFiles: "Depuis Fichiers";
        fromComputer: "Depuis mon ordinateur";
        message: "Message";
        send: "Envoyer";
        hint: "Entrée pour envoyer · Maj + Entrée pour aller à la ligne";
        uploadError: "« {{name}} » : {{error}}";
      };
      picker: {
        title: "Joindre depuis Fichiers";
        description: "Les fichiers restent dans vos documents : le message n’en contient qu’un lien.";
        search: "Rechercher un fichier";
        files: "Fichiers";
        empty: "Aucun fichier trouvé";
        attach: "Joindre";
        attachCount: "Joindre ({{count}})";
      };
      cabinetInbox: {
        allCompanies: "Toutes les entreprises";
        company: "Entreprise";
        emptyHint: "Retrouvez ici les échanges de toutes les entreprises suivies par le cabinet.";
      };
      settings: {
        tabs: {
          entreprises: "Toutes les entreprises";
          reglages: "Réglages";
        };
        unread_one: "{{count}} message non lu";
        unread_other: "{{count}} messages non lus";
      };
      preferences: {
        title: "Affichage des conversations";
        description: "Choisissez comment s’affichent vos conversations. Les changements s’appliquent immédiatement.";
        saved: "Préférence enregistrée";
        resetDone: "Réglages par défaut rétablis";
        reset: "Rétablir les réglages par défaut";
        layout: "Disposition des messages";
        layoutDescription: "Où placer vos messages par rapport à ceux de votre interlocuteur.";
        split: "De part et d’autre";
        splitDescription: "Les messages du cabinet d’un côté, les vôtres de l’autre.";
        start: "Tous du même côté";
        startDescription: "Tous les messages alignés, avec le nom de l’auteur.";
        direction_rtl: "Le sens de lecture suit la langue de votre navigateur ({{language}}) : de droite à gauche, la disposition est donc inversée.";
        direction_ltr: "Le sens de lecture suit la langue de votre navigateur ({{language}}) : de gauche à droite. Dans une langue qui se lit de droite à gauche (arabe, hébreu…), la disposition est inversée.";
        preview: "Aperçu";
        sample: {
          request: "Bonjour, pouvez-vous m’envoyer le relevé bancaire de novembre ?";
          reply: "Bonjour {{name}}, oui bien sûr.";
          followUp: "Je vous le joins dans la journée.";
          thanks: "Parfait, merci !";
        };
      };
    };
  }
}
