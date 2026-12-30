/* Fichier généré par scripts/i18n.mjs (npm run i18n) à partir de fr.json et en.json : ne pas modifier. */
import en from "./en.json";
import fr from "./fr.json";

export const namespace = "common";
export const resources = { fr, en };

declare module "i18next" {
  interface ResourceNamespaceMap {
    common: {
      actions: {
        add: "Ajouter";
        back: "Retour";
        cancel: "Annuler";
        close: "Fermer";
        confirm: "Confirmer";
        copy: "Copier";
        create: "Créer";
        delete: "Supprimer";
        done: "Terminé";
        download: "Télécharger";
        edit: "Modifier";
        import: "Importer";
        next: "Suivant";
        previous: "Précédent";
        remove: "Retirer";
        reset: "Réinitialiser";
        retry: "Réessayer";
        save: "Enregistrer";
        search: "Rechercher";
        show: "Afficher";
        hide: "Masquer";
        validate: "Valider";
        more: "Plus";
      };
      states: {
        copied: "Copié";
        loading: "Chargement…";
        noResults: "Aucun résultat";
        notProvided: "Non renseigné";
        required: "Obligatoire";
        toComplete: "À compléter";
        saved: "Enregistré";
        yes: "Oui";
        no: "Non";
      };
      clipboard: {
        copied: "Copié dans le presse-papiers";
        failed: "Copie impossible";
        failedText: "Le navigateur a refusé l’accès au presse-papiers.";
      };
      dates: {
        justNow: "À l’instant";
        minutesAgo: "Il y a {{count}} min";
        hoursAgo: "Il y a {{count}} h";
        todayAt: "Aujourd’hui, {{time}}";
        yesterdayAt: "Hier, {{time}}";
        groups: {
          today: "Aujourd’hui";
          yesterday: "Hier";
          thisWeek: "Cette semaine";
          thisMonth: "Ce mois-ci";
          older: "Plus ancien";
        };
        since: {
          today: "aujourd’hui";
          days_one: "il y a {{count}} jour";
          days_other: "il y a {{count}} jours";
          months_one: "il y a {{count}} mois";
          months_other: "il y a {{count}} mois";
        };
      };
      roles: {
        mainteneur: "Mainteneur";
        collaborateur: "Collaborateur";
        adherent: "Adhérent";
        invite: "Invité";
      };
      serviceGroups: {
        entreprise: "Espace entreprise";
        utilisateur: "Espace utilisateur";
        cabinet: "Outils du cabinet";
      };
      services: {
        documents: "Fichiers";
        depot: "Dépôt de fichiers";
        recherche: "Recherche";
        messagerie: "Messagerie";
        actualites: "Actualités";
        "tableau-de-bord": "Tableau de bord";
        demarches: "Démarches en ligne";
        "parametres-entreprise": "Paramètres de l’entreprise";
        banque: "Comptes bancaires";
        ventes: "Ventes";
        devis: "Devis";
        factures: "Factures";
        articles: "Articles";
        achats: "Achats";
        "journal-caisse": "Journal de caisse";
        "journal-caisse-saisie": "Saisie de caisse";
        "journal-caisse-parametres": "Paramètres du journal de caisse";
        livrables: "Livrables";
        email: "E-mails";
        trousseau: "Trousseau";
        assistance: "Assistance";
        "messagerie-cabinet": "Messagerie de toutes les entreprises";
        "gestion-actualites": "Gestion des actualités";
        administration: "Administration";
        "suivi-ouvertures": "Suivi des ouvertures";
      };
      environments: {
        production: "Production";
        preproduction: "Préproduction";
        recette: "Recette";
        developpement: "Développement";
      };
      permissions: {
        read: "Lecture";
        create: "Création";
        update: "Modification";
        delete: "Suppression";
      };
      password: {
        error: "8 caractères minimum, avec au moins une majuscule, une minuscule et un chiffre, sans ' \" ` ; \\ < >.";
        rules: {
          length: "8 caractères minimum";
          upper: "Une majuscule";
          lower: "Une minuscule";
          digit: "Un chiffre";
          forbidden: "Aucun des caractères ' \" ` ; \\ < >";
        };
      };
      validation: {
        email: "Adresse e-mail invalide";
        required: "Ce champ est obligatoire";
      };
      sidebar: {
        title: "Barre latérale";
        description: "Navigation de l’application.";
        toggle: "Afficher ou masquer la barre latérale";
      };
      table: {
        show: "Afficher";
        perPage: "par page";
        itemsPerPage: "{{item}} par page";
        range: "{{from}}–{{to}} sur {{total}}";
        previousPage: "Page précédente";
        nextPage: "Page suivante";
        resetFilters: "Réinitialiser les filtres";
      };
      filters: {
        selected_one: "{{count}} sélectionné";
        selected_other: "{{count}} sélectionnés";
        clearSelection: "Effacer la sélection";
        period: "Période";
        from: "Du";
        to: "Au";
        invalidPeriod: "La date de début doit précéder la date de fin.";
        clearPeriod: "Effacer la période";
        since: "Depuis le {{date}}";
        until: "Jusqu’au {{date}}";
        removeFilter: "Retirer le filtre {{label}}";
        presets: {
          today: "Aujourd’hui";
          yesterday: "Hier";
          "7d": "7 derniers jours";
          "30d": "30 derniers jours";
          month: "Ce mois-ci";
        };
      };
      recipients: {
        placeholder: "Ajoutez une ou plusieurs adresses e-mail";
        invalid: "« {{email}} » n’est pas une adresse e-mail valide.";
        remove: "Retirer {{email}}";
        suggestions: "Suggestions";
      };
    };
  }
}
