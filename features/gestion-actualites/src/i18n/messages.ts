/* Fichier généré par scripts/i18n.mjs (npm run i18n) à partir de fr.json et en.json : ne pas modifier. */
import en from "./en.json";
import fr from "./fr.json";

export const namespace = "gestion-actualites";
export const resources = { fr, en };

declare module "i18next" {
  interface ResourceNamespaceMap {
    "gestion-actualites": {
      page: {
        title: "Actualités du cabinet";
        search: "Rechercher une actualité";
        publicationDate: "Date de publication";
        clearDate: "Effacer la date";
        count_one: "{{count}} actualité";
        count_other: "{{count}} actualités";
        add: "Ajouter une actualité";
        perPage: "Actualités par page";
        emptyFiltered: "Aucune actualité trouvée";
        empty: "Aucune actualité";
        createFirst: "Créer la première actualité";
        reset: "Rétablir les actualités de démonstration";
        resetDone: "Actualités de démonstration rétablies";
      };
      columns: {
        illustration: "Illustration";
        publication: "Publication";
        title: "Titre";
        activities: "Activités associées";
        conditions: "Condition d’affichage";
        actions: "Actions";
      };
      toasts: {
        publishedOn: "Publication activée";
        publishedOff: "Publication désactivée";
        updated: "Actualité modifiée";
        added: "Actualité ajoutée";
        hiddenHint: "Publication désactivée : elle n’est pas visible des clients.";
        deleted: "Actualité supprimée";
      };
      delete: {
        title: "Supprimer cette actualité ?";
        description: "« {{title}} » ne sera plus affichée sur l’accueil ni sur la page « Actualités ».";
      };
      row: {
        unpublished: "Non publiée";
        scheduled: "Programmée";
        published: "Publiée";
        allActivities: "Toutes";
        allClients: "Tous les clients";
        unpublish: "Désactiver la publication de « {{title}} »";
        publish: "Publier « {{title}} »";
        edit: "Modifier « {{title}} »";
        delete: "Supprimer « {{title}} »";
      };
      form: {
        editTitle: "Modifier l’actualité";
        description: "Elle apparaîtra sur la page d’accueil des clients concernés.";
        publicationSection: "Information de publication";
        contentSection: "Contenu de l’actualité";
        activitiesSection: "Les activités associées";
        conditionsSection: "Conditions d’affichage";
        publish: "Activer la publication";
        hidden: "Non visible des clients.";
        visibleFrom: "Visible à partir du {{date}}.";
        visibleNow: "Visible dès l’enregistrement.";
        preview: "Aperçu";
        title: "Titre de l’actualité";
        excerpt: "Détail";
        excerptPlaceholder: "Détail de l’actualité.";
        imageUrl: "URL de l’image";
        url: "URL de l’article";
        noActivities: "Aucune activité sélectionnée : l’actualité s’adresse à toutes les activités.";
        legalForm: "Forme juridique";
        allLegalForms: "Toutes les formes juridiques";
        incomeCategory: "Catégorie de revenu";
        allIncomeCategories: "Toutes les catégories";
        payroll: "Client disposant d’une LDM de paie";
        requiredFields: "Champs obligatoires";
        submit: "Valider l’actualité";
        fixErrors: "Certains champs sont à corriger";
        errors: {
          date: "La date de publication est obligatoire";
          title: "Le titre est obligatoire";
          excerpt: "Le détail est obligatoire";
          url: "Lien invalide (il doit commencer par http:// ou https://)";
        };
      };
      activities: {
        add: "Ajouter une activité";
        description: "L’actualité ne sera affichée qu’aux clients exerçant l’une de ces activités (NAF).";
        searchCode: "Rechercher par code NAF";
        searchName: "Rechercher nom de la catégorie";
        sections: "Sections";
        divisions_one: "{{count}} division";
        divisions_other: "{{count}} divisions";
        divisionsSelected_one: "{{selected}} / {{count}} division";
        divisionsSelected_other: "{{selected}} / {{count}} divisions";
        noMatch: "Aucune activité ne correspond à la recherche.";
        section: "Section {{code}}";
        sectionFull: "SECTION {{code}} - {{label}}";
        division: "{{code}} - {{label}}";
        divisionShort: "NAF {{code}}";
        summary: "Récapitulatif";
        clearAll: "Tout désélectionner";
        noneSelected: "Aucune activité sélectionnée";
        backToSections: "Retour aux sections";
        saveSelection: "Enregistrer la sélection";
        remove: "Retirer {{label}}";
      };
    };
  }
}
