/* Fichier généré par scripts/i18n.mjs (npm run i18n) à partir de fr.json et en.json : ne pas modifier. */
import en from "./en.json";
import fr from "./fr.json";

export const namespace = "accueil";
export const resources = { fr, en };

declare module "i18next" {
  interface ResourceNamespaceMap {
    accueil: {
      title: "Accueil";
      shortcuts: {
        label: "Raccourcis";
        emails: "E-mails non lus";
        messages: "Messages non lus";
      };
      customize: "Personnaliser";
      widgetError: "Ce widget n’a pas pu s’afficher.";
      settings: {
        title: "Accueil";
        reset: "Rétablir la disposition par défaut";
        moved: "« {{name}} » déplacé";
        resized: "Taille de « {{name}} » modifiée";
        hidden: "« {{name}} » retiré de l’accueil";
        shown: "« {{name}} » ajouté";
        hide: "Retirer « {{name}} »";
        drag: "Déplacer « {{name}} »";
        unavailable: "Non visible avec vos droits actuels";
        keys: "Flèches : déplacer le widget. Maj + flèches : le redimensionner. Suppr : le retirer de l’accueil.";
        save: "Enregistrer";
        discard: "Annuler les modifications";
        saved: "Disposition de l’accueil enregistrée";
        discarded: "Modifications annulées";
        unsaved: "Modifications non enregistrées : validez-les pour les voir sur votre accueil.";
        upToDate: "Votre accueil est à jour.";
        resetDone: "Disposition par défaut appliquée : enregistrez pour la garder.";
        catalogTitle: "Ajouter un widget";
        add: "Ajouter";
        addNamed: "Ajouter « {{name}} »";
        catalogHint: "Glissez un widget sur la grille, ou ajoutez-le en bas avec +.";
        closeCatalog: "Fermer le catalogue";
        catalogEmpty: "Tous les widgets disponibles sont déjà sur votre accueil.";
        screenLabel: "Taille d’écran";
        screens: {
          "4": "Mobile";
          "6": "Tablette";
          "9": "Portable";
          "12": "Grand écran";
        };
        columns_one: "{{count}} colonne";
        columns_other: "{{count}} colonnes";
        thisScreen: "Cet écran";
        adapted: "Adaptée d’une autre taille d’écran tant que vous ne la modifiez pas";
      };
      empty: {
        title: "Votre accueil est vide";
        text: "Ajoutez les widgets qui vous sont utiles : documents à classer, comptes bancaires, actualités du cabinet…";
        action: "Ajouter des widgets";
      };
    };
  }
}
