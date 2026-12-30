/* Fichier généré par scripts/i18n.mjs (npm run i18n) à partir de fr.json et en.json : ne pas modifier. */
import en from "./en.json";
import fr from "./fr.json";

export const namespace = "shell";
export const resources = { fr, en };

declare module "i18next" {
  interface ResourceNamespaceMap {
    shell: {
      nav: {
        home: "Accueil";
        files: "Fichiers";
        emails: "E-mails";
        messaging: "Messagerie";
        bankAccounts: "Comptes bancaires";
        sales: "Ventes";
        articles: "Articles";
        purchases: "Achats";
        cashJournal: "Journal de caisse";
        dashboard: "Tableau de bord";
        procedures: "Démarches en ligne";
        companySettings: "Paramètres de l’entreprise";
        profile: "Mon profil";
        notifications: "Notifications";
        homeSettings: "Accueil";
        emailSettings: "E-mails";
        messagingSettings: "Messagerie";
        keychain: "Trousseau";
        support: "Assistance";
        firmNews: "Actualités du cabinet";
        administration: "Administration";
        onboarding: "Suivi des ouvertures";
        personalData: "Données personnelles";
        legalInfo: "Informations légales";
        systemStatus: "État du système";
        news: "Actualités";
      };
      sidebar: {
        otherServices: "Autres services";
        testTools: "Outils de test";
        backToCompany: "Retour à l’espace entreprise";
        version: "Version {{v}}";
      };
      header: {
        toggleMenu: "Afficher ou masquer le menu";
        accessDenied: "Accès non autorisé";
        accessDeniedDescription: "Votre compte n’a pas accès à cette page.";
      };
      actions: {
        search: "Rechercher";
        upload: "Déposer";
        notifications: "Notifications";
        notificationPreferences: "Préférences de notification";
        markAllRead: "Tout marquer comme lu ({{count}})";
        seeAllNotifications: "Voir les notifications";
        more: "Plus d’actions";
        withUnread_one: "{{label}} ({{count}} non lue)";
        withUnread_other: "{{label}} ({{count}} non lues)";
      };
      account: {
        menu: "Compte de {{name}}";
        environment: "Environnement";
        role: "Rôle";
        lastLogin: "Dernière connexion";
        lastLoginValue: "Aujourd’hui à 09:14";
        settings: "Paramètres";
        help: "Aide et support";
        legalInfo: "Informations légales";
        support: "Assistance";
        signOut: "Se déconnecter";
      };
      company: {
        connectedUser: "Utilisateur connecté : {{name}}";
        files_one: "{{count}} fichier";
        files_other: "{{count}} fichiers";
        search: "Rechercher une entreprise…";
        list: "Entreprises";
        empty: "Aucune entreprise trouvée.";
        favorite: "Favorite";
      };
    };
  }
}
