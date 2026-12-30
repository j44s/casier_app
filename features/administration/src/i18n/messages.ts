/* Fichier généré par scripts/i18n.mjs (npm run i18n) à partir de fr.json et en.json : ne pas modifier. */
import en from "./en.json";
import fr from "./fr.json";

export const namespace = "administration";
export const resources = { fr, en };

declare module "i18next" {
  interface ResourceNamespaceMap {
    administration: {
      page: {
        title: "Administration";
      };
      tabs: {
        entreprises: "Entreprises";
        utilisateurs: "Utilisateurs";
        contacts: "Contacts";
      };
      columns: {
        name: "Nom";
        email: "E-mail";
        actions: "Actions";
      };
      companies: {
        count_one: "{{count}} entreprise";
        count_other: "{{count}} entreprises";
        search: "Nom, n° de dossier, e-mail, SIRET";
        legalForm: "Forme juridique";
        management: "Gestion administrative";
        managementOf: "Gestion administrative de {{name}}";
        managementFilter: {
          all: "Gestion : toutes";
          on: "Gestion activée";
          off: "Gestion désactivée";
        };
        managementEnabled: "Gestion administrative activée";
        managementDisabled: "Gestion administrative désactivée";
        fileNumber: "N° de dossier";
        siret: "N° SIRET";
        empty: "Aucune entreprise trouvée";
      };
      users: {
        count_one: "{{count}} utilisateur";
        count_other: "{{count}} utilisateurs";
        search: "Matricule, nom, e-mail";
        role: "Rôle";
        noRole: "Sans rôle";
        status: "Statut";
        statuses: {
          actif: "Actif";
          invitation: "Invitation non acceptée";
          inactif: "Inactif";
        };
        enteredSince: "Entrés depuis le";
        clearDate: "Effacer la date";
        matricule: "Matricule";
        access: "Accès";
        entryDate: "Date d’entrée";
        exitDate: "Date de sortie";
        viewInvitation: "Voir l’invitation";
        resetPassword: "Réinitialiser le mot de passe";
        resetSent: "Lien de réinitialisation envoyé";
        simulated: "{{email}} (simulation)";
        empty: "Aucun utilisateur trouvé";
        updated: "Utilisateur modifié";
        add: {
          action: "Ajouter un utilisateur";
          title: "Ajouter un utilisateur";
          firstName: "Prénom";
          lastName: "Nom";
          email: "E-mail";
          created: "Utilisateur ajouté";
        };
        reopen: {
          action: "Réouvrir le compte";
          reopened: "Compte réouvert";
        };
        invitation: {
          title: "Invitation en attente";
          description: "{{name}} n’a pas encore activé son compte.";
          cancel: "Annuler l’invitation";
          cancelled: "Invitation annulée";
          resend: "Renvoyer";
          resent: "Invitation renvoyée";
        };
        edit: {
          title: "Modifier l’utilisateur";
          demoRole: "Compte de démonstration : son rôle ne se modifie pas.";
          invalidDates: "La date de sortie doit être postérieure à la date d’entrée.";
          ownAccess: "Vous ne pouvez pas retirer votre propre accès à l’administration.";
        };
        accessSummary: {
          byRole: "Selon le rôle";
          none: "Aucun droit";
          permissions_one: "{{count}} permission";
          permissions_other: "{{count}} permissions";
          custom: "Personnalisés · {{label}}";
        };
      };
      access: {
        title: "Droits d’accès";
        roleRights: "Droits du rôle";
        byRole: "Selon le rôle";
        all: "Tous les droits";
        allHint: "Toutes les actions de tous les services accessibles à ce rôle.";
        staffOnly: "Réservé aux collaborateurs du cabinet.";
        rolesOnly: "Réservé au rôle {{roles}}.";
        notForRole: "Non disponible pour ce rôle.";
        needRole: "Attribuez d’abord un rôle.";
        actionsOf: "Actions : {{service}}";
        allActions: "Toutes les actions";
        allActionsTitle: "{{id}}.* · toutes les actions";
        permissions: "Permissions";
        none: "Aucun droit";
      };
      services: {
        documents: {
          description: "Explorateur de fichiers, aperçu et corbeille.";
          actions: {
            read: "Parcourir et ouvrir les fichiers";
            create: "Créer des dossiers, importer des fichiers";
            update: "Renommer, déplacer";
            delete: "Mettre à la corbeille";
          };
        };
        depot: {
          description: "Bouton « Déposer » de la barre d’application.";
          actions: {
            create: "Déposer des fichiers";
          };
        };
        recherche: {
          description: "Bouton « Rechercher » et raccourci ⌘K.";
          actions: {
            read: "Rechercher dans les fichiers";
          };
        };
        messagerie: {
          description: "Conversations avec le cabinet.";
          actions: {
            read: "Lire les conversations";
            create: "Écrire et démarrer des conversations";
          };
        };
        actualites: {
          description: "Actualités du cabinet sur l’accueil et leur page.";
          actions: {
            read: "Lire les actualités";
          };
        };
        "tableau-de-bord": {
          description: "Indicateurs et graphiques de l’entreprise (autres services).";
          actions: {
            read: "Consulter le tableau de bord";
          };
        };
        demarches: {
          description: "Accès aux portails administratifs : ameli, URSSAF, impots.gouv… (autres services).";
          actions: {
            read: "Consulter les démarches";
          };
        };
        "parametres-entreprise": {
          description: "Fiche de l’entreprise, collecte des documents, propriétaires et invités du coffre.";
          actions: {
            read: "Consulter les paramètres";
            create: "Ajouter des propriétaires, inviter";
            update: "Modifier la fiche, la collecte et les accès";
            delete: "Retirer des propriétaires et des invités";
          };
        };
        banque: {
          description: "Comptes et transactions de l’entreprise, connexions bancaires, paiement des factures.";
          actions: {
            read: "Consulter les comptes et les transactions";
            create: "Connecter une banque";
            update: "Payer, déclarer un paiement, rapprocher, gérer les IBAN et les réglages";
            delete: "Retirer une banque";
          };
        };
        ventes: {
          description: "Écran Ventes et clients (devis et factures ont chacun leur service).";
          actions: {
            read: "Ouvrir l’écran Ventes, consulter les clients";
            create: "Créer des clients";
            update: "Modifier les clients";
            delete: "Supprimer des clients";
          };
        };
        devis: {
          description: "Onglet « Devis » de l’écran Ventes.";
          actions: {
            read: "Consulter les devis";
            create: "Créer des devis";
            update: "Modifier, envoyer, changer l’état d’un devis";
            delete: "Supprimer un devis brouillon";
          };
        };
        factures: {
          description: "Onglet « Factures » de l’écran Ventes (factures et avoirs) et factures à approuver de l’accueil.";
          actions: {
            read: "Consulter les factures et les avoirs";
            create: "Créer des factures et des avoirs";
            update: "Modifier, envoyer, encaisser, approuver ou refuser une facture";
            delete: "Supprimer une facture brouillon";
          };
        };
        articles: {
          description: "Écran Articles (base article).";
          actions: {
            read: "Ouvrir l’écran Articles, consulter les articles";
            create: "Créer des articles";
            update: "Modifier les articles";
            delete: "Supprimer des articles";
          };
        };
        achats: {
          description: "Factures fournisseurs et montants à payer (widget de l’accueil).";
          actions: {
            read: "Consulter les achats";
          };
        };
        "journal-caisse": {
          description: "Écran Journal de caisse (Z de caisse) : activation du module et calendrier mensuel.";
          actions: {
            read: "Ouvrir le journal de caisse et consulter le calendrier";
            update: "Marquer une journée comme fermeture ou repos";
          };
        };
        "journal-caisse-saisie": {
          description: "Saisie journalière des Z de caisse (ventes, encaissements, espèces et clôture).";
          actions: {
            read: "Consulter la saisie d’une journée de caisse";
            create: "Ouvrir et saisir une nouvelle journée de caisse";
            update: "Modifier une saisie, marquer une fermeture et clôturer la caisse";
          };
        };
        "journal-caisse-parametres": {
          description: "Gestion des caisses enregistreuses, catégories de produits et moyens de paiement.";
          actions: {
            read: "Consulter les paramètres du journal de caisse";
            create: "Ajouter des caisses, catégories et moyens de paiement";
            update: "Modifier les caisses, catégories et moyens de paiement";
            delete: "Supprimer des caisses, catégories ou moyens de paiement";
          };
        };
        livrables: {
          description: "Documents produits par le cabinet, à valider par l’entreprise (widget de l’accueil).";
          actions: {
            read: "Consulter les livrables";
            update: "Valider un livrable";
          };
        };
        email: {
          description: "Boîte e-mail, règles de tri et réglages.";
          actions: {
            read: "Lire les e-mails";
            create: "Écrire, répondre, transférer";
            update: "Classer (libellés, archives, suivis) et modifier les réglages";
            delete: "Supprimer";
          };
        };
        trousseau: {
          description: "Mots de passe protégés par un code.";
          actions: {
            read: "Consulter les mots de passe";
            create: "Ajouter";
            update: "Modifier";
            delete: "Supprimer";
          };
        };
        assistance: {
          description: "Réglages et demandes d’assistance.";
          actions: {
            read: "Consulter";
            update: "Modifier les réglages";
          };
        };
        "messagerie-cabinet": {
          description: "Conversations de toutes les entreprises, vues du cabinet.";
          actions: {
            read: "Lire les conversations";
            create: "Répondre aux entreprises";
          };
        };
        "gestion-actualites": {
          description: "Rédiger et publier les actualités du cabinet.";
          actions: {
            read: "Consulter";
            create: "Rédiger";
            update: "Modifier, publier";
            delete: "Supprimer";
          };
        };
        administration: {
          description: "Entreprises, utilisateurs, contacts et droits d’accès.";
          actions: {
            read: "Consulter";
            create: "Ajouter";
            update: "Modifier, gérer les droits";
            delete: "Supprimer";
          };
        };
        "suivi-ouvertures": {
          description: "Dossiers, collectes d’adhésion et invitations.";
          actions: {
            read: "Consulter";
            create: "Inviter";
            update: "Valider, relancer";
            delete: "Supprimer";
          };
        };
      };
      contacts: {
        count_one: "{{count}} contact";
        count_other: "{{count}} contacts";
        search: "Nom, e-mail, n° de téléphone";
        deletableOnly: "Contacts supprimables uniquement";
        phone: "Téléphone";
        deleteOf: "Supprimer {{name}}";
        lockedLabel: "Suppression impossible : contact rattaché à un dossier";
        lockedHint: "Rattaché à un dossier : suppression impossible";
        empty: "Aucun contact trouvé";
        deleteTitle: "Supprimer ce contact ?";
        deleteDescription: "{{name}} sera retiré de la liste des contacts du cabinet.";
        deleted: "Contact supprimé";
      };
    };
  }
}
