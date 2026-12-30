/* Fichier généré par scripts/i18n.mjs (npm run i18n) à partir de fr.json et en.json : ne pas modifier. */
import en from "./en.json";
import fr from "./fr.json";

export const namespace = "email";
export const resources = { fr, en };

declare module "i18next" {
  interface ResourceNamespaceMap {
    email: {
      settingsPage: {
        title: "Réglages des e-mails";
        description: "Affichage de la boîte, tri automatique, libellés, expéditeurs bloqués, signature et réponse automatique.";
      };
      folders: {
        inbox: "Boîte de réception";
        starred: "Suivis";
        sent: "Envoyés";
        archive: "Archives";
        spam: "Indésirables";
        trash: "Corbeille";
      };
      size: {
        b: "{{value}} o";
        kb: "{{value}} Ko";
        mb: "{{value}} Mo";
      };
      messageCount_one: "{{count}} message";
      messageCount_other: "{{count}} messages";
      actions: {
        archive: "Archiver";
        restore: "Remettre dans la boîte de réception";
        reportSpam: "Signaler comme indésirable";
        deleteForever: "Supprimer définitivement";
        markRead: "Marquer comme lu";
        markUnread: "Marquer comme non lu";
        follow: "Suivre";
        unfollow: "Ne plus suivre";
      };
      labelMenu: {
        title: "Libellés";
        manage: "Gérer les libellés…";
      };
      mailbox: {
        labelFallback: "Libellé";
        periods: {
          all: "Toute période";
          last7: "7 derniers jours";
          last30: "30 derniers jours";
        };
        sentTo: "À : {{names}}";
        select: "Sélectionner « {{subject}} »";
        received: {
          inbox: "Nouveau message";
          spam: "Nouveau message (rangé dans Indésirables)";
          archive: "Nouveau message (rangé dans Archives)";
          description: "{{name}} : {{subject}}";
          show: "Voir";
        };
        bulk: {
          archived_one: "{{count}} message archivé";
          archived_other: "{{count}} messages archivés";
          moved_one: "{{count}} message déplacé";
          moved_other: "{{count}} messages déplacés";
          reported_one: "{{count}} message signalé";
          reported_other: "{{count}} messages signalés";
          deletedForever_one: "{{count}} message supprimé définitivement";
          deletedForever_other: "{{count}} messages supprimés définitivement";
          trashed_one: "{{count}} message placé dans la corbeille";
          trashed_other: "{{count}} messages placés dans la corbeille";
        };
        viewPicker: "Dossier ou libellé";
        folders: "Dossiers";
        labels: "Libellés";
        manage: "Gérer les libellés et les règles";
        newMessage: "Nouveau message";
        searchIn: "Rechercher dans {{view}}";
        searchLabel: "Rechercher dans les e-mails";
        filters: {
          unread: "Non lus";
          starred: "Suivis";
          attachments: "Pièces jointes";
          clear: "Effacer";
        };
        selectAll: "Tout sélectionner";
        refresh: "Relever les messages";
        emptyTrash: "Vider la corbeille";
        trashEmptied: "Corbeille vidée";
        noMatch: "Aucun message ne correspond aux filtres.";
        clearFilters: "Effacer les filtres";
        emptyView: "Aucun message dans « {{view}} ».";
        selectPrompt: "Sélectionnez un message pour l’afficher";
        rulesHint: {
          before: "Triez automatiquement vos e-mails avec des règles, depuis les";
          link: "réglages des e-mails";
          after: ".";
        };
      };
      composer: {
        titles: {
          new: "Nouveau message";
          reply: "Répondre";
          forward: "Transférer";
        };
        description: "Démonstration : le message est rangé dans « Envoyés », rien n’est expédié.";
        to: "À";
        remove: "Retirer {{name}}";
        placeholder: "Nom ou adresse e-mail";
        recipients: "Destinataires";
        subject: "Objet";
        bodyPlaceholder: "Votre message";
        body: "Message";
        send: "Envoyer";
        noRecipient: "Ajoutez au moins un destinataire";
        sent: "Message envoyé";
        sentDescription: "Retrouvez-le dans « Envoyés ».";
        noSubject: "(Sans objet)";
      };
      detail: {
        back: "Retour à la liste";
        quote: "Le {{date}}, {{name}} <{{email}}> a écrit :";
        forwardHeader: "---------- Message transféré ----------\nDe : {{name}} <{{email}}>\nObjet : {{subject}}";
        replyPrefix: "Re: ";
        forwardPrefix: "Tr: ";
        toasts: {
          archived: "Message archivé";
          moved: "Message déplacé";
          reported: "Message signalé comme indésirable";
          deletedForever: "Message supprimé définitivement";
          trashed: "Message placé dans la corbeille";
        };
        you: "Vous";
        toLine: "À : {{names}}";
        me: "moi";
        noRecipient: "(aucun destinataire)";
        attachments_one: "{{count}} pièce jointe";
        attachments_other: "{{count}} pièces jointes";
        demoAttachment: "Pièce jointe de démonstration";
        demoAttachmentDescription: "« {{name}} » n’est pas disponible dans la maquette.";
        reply: "Répondre";
        forward: "Transférer";
      };
      settings: {
        sections: {
          affichage: "Affichage";
          regles: "Règles de tri";
          libelles: "Libellés";
          expediteurs: "Expéditeurs bloqués";
          signature: "Signature";
          absence: "Réponse automatique";
        };
        nav: "Sections des réglages";
        readOnly: "Vous pouvez consulter ces réglages, mais pas les modifier : le droit « Modification » du service E-mails ne vous a pas été accordé.";
        saved: "Réglage enregistré";
      };
      display: {
        description: "Disposition de la boîte et densité de la liste.";
        default: "Par défaut";
        defaultRestored: "Affichage par défaut rétabli";
        readingPane: "Volet de lecture";
        pane: {
          rightTitle: "À droite de la liste";
          rightDescription: "La liste et le message ouvert côte à côte.";
          noneTitle: "Sans volet";
          noneDescription: "La liste en pleine largeur ; le message s’ouvre à sa place.";
        };
        density: "Densité de la liste";
        densities: {
          comfortableTitle: "Confortable";
          comfortableDescription: "Avatar, objet et aperçu sur plusieurs lignes.";
          compactTitle: "Compacte";
          compactDescription: "Une ligne par message, plus de messages à l’écran.";
        };
        snippets: "Afficher un aperçu du texte dans la liste";
      };
      rules: {
        description: "Appliquées dans l’ordre à chaque message reçu : libellé, lecture, suivi ou archivage automatiques.";
        applyAll: "Appliquer aux messages reçus";
        sorted_one: "{{count}} message trié";
        sorted_other: "{{count}} messages triés";
        noneToSort: "Aucun message à trier";
        appliedDescription: "Règles et expéditeurs bloqués appliqués aux messages déjà reçus.";
        new: "Nouvelle règle";
        empty: "Aucune règle. Créez-en une pour trier vos messages automatiquement.";
        enable: "Activer la règle";
        disable: "Désactiver la règle";
        edit: "Modifier la règle";
        delete: "Supprimer la règle";
        enabled: "Règle activée";
        disabled: "Règle désactivée";
        deleted: "Règle supprimée";
        condition: {
          from: "Si l’expéditeur contient « {{value}} »";
          subject: "Si l’objet contient « {{value}} »";
          body: "Si le message contient « {{value}} »";
          any: "Si l’expéditeur, l’objet ou le message contient « {{value}} »";
        };
        actions: {
          label: "libellé « {{name}} »";
          labelDeleted: "supprimé";
          markRead: "marquer comme lu";
          star: "suivre";
          archive: "archiver";
          none: "aucune action";
        };
        fields: {
          from: "L’expéditeur";
          subject: "L’objet";
          body: "Le message";
          any: "L’expéditeur, l’objet ou le message";
        };
      };
      ruleDialog: {
        newTitle: "Nouvelle règle";
        editTitle: "Modifier la règle";
        description: "Triez automatiquement les messages qui arrivent.";
        if: "Si…";
        field: "Champ";
        contains: "contient";
        valuePlaceholder: "ex. : facture, @exemple.fr";
        valueLabel: "Texte recherché";
        matching_one: "{{count}} message actuel correspond à cette condition.";
        matching_other: "{{count}} messages actuels correspondent à cette condition.";
        hint: "Majuscules et accents ne sont pas pris en compte.";
        then: "Alors…";
        applyLabel: "Appliquer le libellé";
        noLabel: "Aucun libellé";
        label: "Libellé";
        flags: {
          markRead: "Marquer comme lu";
          star: "Suivre (étoile)";
          archive: "Archiver (ignorer la boîte de réception)";
        };
        create: "Créer la règle";
        created: "Règle créée";
        updated: "Règle modifiée";
        appliesNext: "Elle s’applique aux prochains messages reçus.";
      };
      labels: {
        description: "Classez vos messages ; un message peut avoir plusieurs libellés.";
        color: "Couleur du libellé";
        hue: "Teinte {{hue}}";
        name: "Nom du libellé {{name}}";
        renamed: "Libellé renommé";
        delete: "Supprimer le libellé {{name}}";
        deleted: "Libellé « {{name}} » supprimé";
        deletedDescription: "Il a été retiré des messages, qui sont conservés.";
        newPlaceholder: "Nouveau libellé";
        newName: "Nom du nouveau libellé";
        exists: "Ce libellé existe déjà";
        created: "Libellé créé";
      };
      blocked: {
        description: "Leurs messages arrivent directement dans « Indésirables ». Bloquez une adresse ou tout un domaine.";
        unblock: "Débloquer {{address}}";
        unblocked: "Expéditeur débloqué";
        none: "Aucun expéditeur bloqué.";
        placeholder: "nom@exemple.fr ou @exemple.fr";
        label: "Adresse ou domaine à bloquer";
        block: "Bloquer";
        invalid: "Adresse invalide";
        invalidDescription: "Saisissez une adresse (nom@exemple.fr) ou un domaine (@exemple.fr).";
        blocked: "Expéditeur bloqué";
      };
      signature: {
        description: "Ajoutée à la fin de vos nouveaux messages et de vos réponses.";
        placeholder: "Prénom Nom\nFonction · Entreprise\n06 00 00 00 00";
        save: "Enregistrer la signature";
        saved: "Signature enregistrée";
      };
      autoReply: {
        description: "Pendant une absence, répond automatiquement aux messages reçus (sauf indésirables).";
        enable: "Activer la réponse automatique";
        subject: "Objet";
        subjectLabel: "Objet de la réponse automatique";
        messageLabel: "Message de la réponse automatique";
        enabled: "Réponse automatique activée";
        saved: "Réponse automatique enregistrée";
      };
    };
  }
}
