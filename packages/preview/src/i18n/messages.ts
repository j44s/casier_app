/* Fichier généré par scripts/i18n.mjs (npm run i18n) à partir de fr.json et en.json : ne pas modifier. */
import en from "./en.json";
import fr from "./fr.json";

export const namespace = "preview";
export const resources = { fr, en };

declare module "i18next" {
  interface ResourceNamespaceMap {
    preview: {
      viewer: {
        previous: "Fichier précédent";
        next: "Fichier suivant";
        position: "{{index}} / {{total}}";
        toolbar: "Outils du document";
        zoomOut: "Zoom arrière";
        zoomIn: "Zoom avant";
        fit: "Ajuster à la largeur";
        fitted: "Ajusté";
        zoom: "{{value}} %";
        showSide: "Afficher les informations";
        hideSide: "Masquer les informations";
        split: "Découper";
      };
      body: {
        noPreview: "Pas d’aperçu pour ce type de fichier.";
        download: "Télécharger ({{size}})";
        loading: "Chargement…";
        unreadable: "Impossible de lire ce fichier.";
        truncated: "… (aperçu limité aux 512 premiers Ko)";
      };
      unsaved: {
        title: "Abandonner les modifications ?";
        description: "Les informations saisies pour ce document n’ont pas été enregistrées.";
        keep: "Continuer la saisie";
        discard: "Abandonner";
      };
      split: {
        title: "Découper le document";
        exit: "Revenir au document";
        document: "Document {{index}}";
        pages_one: "{{count}} page";
        pages_other: "{{count}} pages";
        documents_one: "{{count}} document";
        documents_other: "{{count}} documents";
        summary: "{{pages}} · {{documents}}";
        cutBefore: "Couper avant la page {{page}}";
        cutHere: "Couper ici";
        join: "Rattacher les documents {{first}} et {{second}}";
        joinTip: "Rattacher les deux documents";
        dropNew: "Déposer ici pour créer un nouveau document";
        onePerDocument: "Une page par document";
        everyTwo: "Toutes les 2 pages";
        pending: "Découpe…";
        confirmMany: "Créer {{count}} documents ?";
        confirmOne: "Enregistrer le document modifié ?";
        page: "Page {{page}}";
        rotated: "tournée de {{degrees}}°";
        degrees: "{{degrees}}°";
        where: "Document {{group}} · page {{index}} sur {{total}}";
        previewOf: "Aperçu de la page {{page}}";
        closePreview: "Fermer l’aperçu";
        show: "Afficher la page {{page}}";
        previous: "Page précédente";
        next: "Page suivante";
        rotate: "Tourner";
        remove: "Retirer la page";
        moveBefore: "Déplacer avant";
        moveAfter: "Déplacer après";
        loadingPage: "Chargement de la page";
        errors: {
          empty: "aucune page";
          emptyDocument: "un document n’a aucune page";
          missingPage: "page inexistante";
          pageTwice: "page utilisée deux fois";
          badRotation: "rotation invalide";
        };
      };
    };
  }
}
