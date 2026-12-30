/* Fichier généré par scripts/i18n.mjs (npm run i18n) à partir de fr.json et en.json : ne pas modifier. */
import en from "./en.json";
import fr from "./fr.json";

export const namespace = "notifications";
export const resources = { fr, en };

declare module "i18next" {
  interface ResourceNamespaceMap {
    notifications: {
      title: "Notifications";
      tabs: {
        list: "Mes notifications";
        preferences: "Préférences";
      };
      events: {
        depot: {
          label: "Dépôt de fichier";
          description: "Un document ou une facture est déposé dans un coffre.";
        };
        partage: {
          label: "Partage";
          description: "On vous donne accès à un dossier ou à une entreprise.";
        };
        import: {
          label: "Import terminé";
          description: "Un import de fichiers est terminé.";
        };
        signature: {
          label: "Signature";
          description: "Un document attend votre signature.";
        };
        echeance: {
          label: "Échéance";
          description: "Une échéance fiscale approche (TVA, CFE…).";
        };
        paie: {
          label: "Paie";
          description: "Les bulletins de paie sont disponibles.";
        };
        stockage: {
          label: "Stockage";
          description: "L’espace de stockage d’une entreprise est presque plein.";
        };
        securite: {
          label: "Sécurité";
          description: "Une connexion depuis un nouvel appareil est détectée.";
        };
        message: {
          label: "Message";
          description: "Votre cabinet vous écrit dans la messagerie.";
        };
        "message-client": {
          label: "Message d’une entreprise";
          description: "Une entreprise écrit au cabinet (vue de toutes les entreprises).";
        };
        actualite: {
          label: "Actualité";
          description: "Le cabinet publie une nouvelle actualité.";
        };
        paiement: {
          label: "Paiement";
          description: "Une facture est payée par Bridge ou un paiement est déclaré.";
        };
        banque: {
          label: "Banque à reconnecter";
          description: "La connexion à une banque a expiré ou est en erreur.";
        };
        justificatif: {
          label: "Transactions à justifier";
          description: "De nouvelles transactions bancaires attendent leur pièce justificative.";
        };
      };
      domains: {
        comptabilite: "Comptabilité";
        fiscal: "Fiscal";
        social: "Social";
        juridique: "Juridique";
        general: "Général";
      };
      personal: "Compte personnel";
      status: {
        unread: "Non lue";
        read: "Lue";
      };
      list: {
        noMatch: "Aucune notification ne correspond aux filtres";
        empty: "Aucune notification";
        deleted_one: "{{count}} notification supprimée";
        deleted_other: "{{count}} notifications supprimées";
        markedRead_one: "{{count}} notification marquée comme lue";
        markedRead_other: "{{count}} notifications marquées comme lues";
        markedUnread_one: "{{count}} notification marquée comme non lue";
        markedUnread_other: "{{count}} notifications marquées comme non lues";
        allRead: "Toutes les notifications sont marquées comme lues";
        removed: "Notification supprimée";
      };
      toolbar: {
        search: "Rechercher dans les notifications";
        query: "« {{query}} »";
        status: "Statut";
        all: "Toutes";
        unread: "Non lues";
        unreadCount: "Non lues ({{n}})";
        company: "Entreprise";
        searchCompany: "Rechercher une entreprise";
        eventType: "Type d’événement";
        domain: "Domaine";
        selected_one: "{{count}} sélectionnée";
        selected_other: "{{count}} sélectionnées";
        markRead: "Marquer comme lu";
        markUnread: "Marquer comme non lu";
        clearSelection: "Annuler la sélection";
        results_one: "{{count}} notification";
        results_other: "{{count}} notifications";
        markAllRead: "Tout marquer comme lu";
      };
      table: {
        selectAll_one: "Sélectionner la notification";
        selectAll_other: "Sélectionner les {{count}} notifications";
        select: "Sélectionner la notification";
        type: "Type";
        company: "Entreprise";
        detail: "Détail";
        domain: "Domaine";
        date: "Date";
        open: "Ouvrir";
        unread: "(non lue)";
        loadMore: "Charger plus";
        shown: "{{visible}} sur {{total}}";
      };
      sheet: {
        company: "Entreprise";
        domain: "Domaine";
        status: "Statut";
        openInFiles: "Voir dans Fichiers";
        openBank: "Voir les comptes bancaires";
        previous: "Notification précédente";
        next: "Notification suivante";
      };
      preferences: {
        saved: "Préférences de notification enregistrées";
        types: {
          title: "Types de notification";
          description: "Choisissez, pour chaque événement, où vous souhaitez être prévenu.";
          event: "Événement";
          enableAll: "Activer tout {{channel}}";
          disableAll: "Désactiver tout {{channel}}";
          switch: "{{event}} — {{channel}}";
          footnote: "Les alertes de sécurité sont obligatoires dans le navigateur et par e-mail. Les types désactivés « Dans le navigateur » n’apparaissent plus dans la liste ni dans la cloche.";
        };
        groups: {
          documents: "Documents";
          fiscal: "Fiscal et social";
          banque: "Banque et paiements";
          messagerie: "Messagerie et actualités";
          compte: "Compte et espace";
        };
        channels: {
          app: {
            label: "Dans le navigateur";
            short: "Navigateur";
            inline: "dans le navigateur";
          };
          email: {
            label: "Par e-mail";
            short: "E-mail";
            inline: "par e-mail";
          };
          mobile: {
            label: "Sur l’application mobile";
            short: "Mobile";
            inline: "sur l’application mobile";
          };
        };
        email: {
          title: "E-mails";
          description: "À quel rythme recevoir les notifications par e-mail.";
          frequency: "Fréquence des e-mails";
          frequencies: {
            immediate: {
              label: "Immédiatement";
              description: "Un e-mail par notification.";
            };
            daily: {
              label: "Résumé quotidien";
              description: "Un seul e-mail par jour, à l’heure choisie.";
            };
            weekly: {
              label: "Résumé hebdomadaire";
              description: "Un e-mail chaque lundi, à l’heure choisie.";
            };
          };
          sendTime: "Heure d’envoi";
          none: "Aucun type de notification n’est activé par e-mail.";
        };
        quiet: {
          title: "Ne pas déranger";
          description: "Aucune notification mobile pendant cette plage horaire.";
          enable: "Activer la plage « Ne pas déranger »";
          from: "De";
          to: "À";
        };
        companies: {
          title: "Entreprises suivies";
          description: "Recevoir les notifications de ces entreprises uniquement.";
          all: "Toutes les entreprises";
          personal: "Les notifications de votre compte personnel sont toujours reçues.";
        };
        restoreDefaults: "Rétablir les valeurs par défaut";
        unsaved: "Modifications non enregistrées";
      };
    };
  }
}
