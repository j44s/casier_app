/* Fichier généré par scripts/i18n.mjs (npm run i18n) à partir de fr.json et en.json : ne pas modifier. */
import en from "./en.json";
import fr from "./fr.json";

export const namespace = "suivi-ouvertures";
export const resources = { fr, en };

declare module "i18next" {
  interface ResourceNamespaceMap {
    "suivi-ouvertures": {
      page: {
        title: "Suivi des ouvertures";
        tabs: {
          dossiers: "Suivi des dossiers";
          collectes: "Collectes d’adhésion";
          invitations: "Envoi des invitations";
        };
        todo: {
          dossiers_one: "{{count}} dossier";
          dossiers_other: "{{count}} dossiers";
          collectes_one: "{{count}} collecte avec des pièces à valider";
          collectes_other: "{{count}} collectes avec des pièces à valider";
          invitations_one: "{{count}} invitation à envoyer";
          invitations_other: "{{count}} invitations à envoyer";
        };
      };
      simulation: "Simulation : aucun e-mail n’est réellement envoyé.";
      remindSent: "Relance envoyée";
      stages: {
        sans: "Sans propriétaire";
        "a-inviter": "À inviter";
        invite: "Invitation envoyée";
        partiel: "Ouvert en partie";
        ouvert: "Ouvert";
      };
      ownerStatus: {
        actif: "Inscrit";
        invite: "Invité";
        "non-invite": "Non invité";
      };
      dossiers: {
        filterByStage: "Filtrer par état";
        count_one: "{{count}} dossier";
        count_other: "{{count}} dossiers";
        search: "Raison sociale ou n° de dossier";
        columns: {
          fileNumber: "N° de dossier";
          name: "Nom du dossier";
          owners: "Propriétaires inscrits";
          stage: "État";
          importDate: "Date d’import";
          detail: "Détail";
        };
        registered_one: "{{count}}/{{total}} inscrit";
        registered_other: "{{count}}/{{total}} inscrits";
        noOwner: "Aucun propriétaire";
        view: "Voir le dossier {{name}}";
        itemLabel: "Dossiers";
        empty: "Aucun dossier trouvé";
      };
      dossier: {
        invitationsSent_one: "Invitation envoyée";
        invitationsSent_other: "{{count}} invitations envoyées";
        steps: {
          imported: "Dossier importé";
          owners: "Propriétaires identifiés";
          ownersDetail_one: "{{count}} propriétaire";
          ownersDetail_other: "{{count}} propriétaires";
          invitations: "Invitations envoyées";
          toSend: "{{total}} à envoyer";
          access: "Accès activé";
          registered: "{{active}}/{{total}} inscrits";
        };
        history: {
          title: "Historique";
          imported: "Dossier importé dans Coffre-fort sécurisé";
          invited: "Invitation envoyée à {{name}}";
          activated: "{{name}} a activé son accès";
        };
        importedOn: "Importé le {{date}}";
        progress: "Avancement de l’ouverture";
        owners: "Propriétaires ({{total}})";
        inviteAll: "Inviter les {{total}}";
        noOwners: "Aucun propriétaire n’est rattaché à ce dossier : personne ne peut encore y accéder.";
        registeredOn: "Inscrit le {{date}} · dernière connexion le {{lastLogin}}";
        invitedOn: "Invité le {{date}}, en attente d’activation";
        notInvited: "Pas encore invité";
        invite: "Inviter";
        remind: "Relancer";
        ownerAdded: "Propriétaire ajouté";
        ownerAddedHint: "Vous pouvez maintenant l’inviter.";
        addOwner: "Ajouter un propriétaire";
        firstName: "Prénom";
        lastName: "Nom";
        email: "Adresse e-mail";
      };
      pieces: {
        kbis: "Extrait Kbis";
        statutes: "Statuts signés";
        idCard: "Pièce d’identité du dirigeant";
        rib: "RIB de l’entreprise";
        sepaMandate: "Mandat de prélèvement SEPA";
        engagementLetter: "Lettre de mission signée";
      };
      pieceStatus: {
        validee: "Validée";
        "a-valider": "À valider";
        manquante: "Manquante";
        refusee: "Refusée";
      };
      collections: {
        search: "Entreprise ou contact";
        summary_one: "{{pending}} en cours · {{count}} approuvée";
        summary_other: "{{pending}} en cours · {{count}} approuvées";
        pendingTitle: "Collectes en cours";
        approvedTitle: "Collectes approuvées";
        piecesValidated: "Pièces validées";
        toReview: "{{total}} à valider";
        missing_one: "{{count}} manquante";
        missing_other: "{{count}} manquantes";
        readyToApprove: "Prête à approuver";
        updatedOn: "Modifiée le {{date}}";
        approvedOn: "Approuvée le {{date}}";
        emptyPending: "Aucune collecte en cours";
        emptyPendingSearch: "Aucune collecte en cours trouvée";
        emptyApproved: "Aucune collecte approuvée";
        emptyApprovedSearch: "Aucune collecte approuvée trouvée";
      };
      collection: {
        inProgress: "Collecte en cours";
        kpi: {
          validated: "Validées";
          toReview: "À valider";
          missing: "Manquantes";
        };
        requested: "Pièces demandées ({{total}})";
        pieceUpdatedOn: "Mise à jour le {{date}}";
        notUploaded: "Pas encore déposée";
        refuse: "Refuser";
        refused: "Pièce refusée";
        refusedHint: "{{piece}} : le contact devra la redéposer.";
        validated: "Pièce validée";
        timeline: "Chronologie";
        opened: "Collecte ouverte";
        lastUpdate: "Dernière modification";
        remindHint_one: "{{contact}} : {{count}} pièce à déposer (simulation).";
        remindHint_other: "{{contact}} : {{count}} pièces à déposer (simulation).";
        remind_one: "Relancer pour {{count}} pièce";
        remind_other: "Relancer pour {{count}} pièces";
        noMissing: "Aucune pièce manquante";
        allValidatedRequired: "Toutes les pièces doivent être validées";
        approved: "Adhésion approuvée";
        approve: "Approuver l’adhésion";
      };
      invitations: {
        status: {
          prete: "Prête";
          erreur: "Erreur";
          envoyee: "Envoyée";
        };
        all: "Toutes";
        sent_one: "{{count}} invitation envoyée";
        sent_other: "{{count}} invitations envoyées";
        notSent_one: "{{count}} en erreur non envoyée : corrigez les adresses d’abord.";
        notSent_other: "{{count}} en erreur non envoyées : corrigez les adresses d’abord.";
        noneSent: "Aucune invitation envoyée";
        noneSentHint: "Les invitations sélectionnées sont en erreur.";
        deleted: "Invitation supprimée";
        fixed: "Adresse corrigée";
        fixedHint: "L’invitation est prête à être envoyée.";
        search: "N° ou nom de dossier";
        date: "Date de l’invitation";
        clearDate: "Effacer la date";
        filterByStatus: "Filtrer par statut";
        sendAll: "Tout envoyer";
        sendAllCount: "Tout envoyer ({{total}})";
        selected_one: "{{count}} sélectionnée";
        selected_other: "{{count}} sélectionnées";
        send: "Envoyer";
        deselect: "Désélectionner";
        selectAll: "Sélectionner toutes les invitations non envoyées";
        columns: {
          dossier: "Dossier";
          date: "Date";
          status: "Statut";
        };
        select: "Sélectionner {{fileNumber}} – {{name}}";
        recipients_one: "{{count}} destinataire";
        recipients_other: "{{count}} destinataires";
        delete: "Supprimer l’invitation {{fileNumber}}";
        showRecipients: "Voir les destinataires";
        hideRecipients: "Masquer les destinataires";
        itemLabel: "Invitations";
        empty: "Aucune invitation trouvée";
        recipientError: {
          invalid: "Adresse e-mail invalide";
          missing: "Adresse e-mail manquante";
        };
        emailPlaceholder: "adresse@exemple.fr";
        newEmail: "Nouvelle adresse e-mail de {{name}}";
        fix: "Corriger";
      };
    };
  }
}
