/* Fichier généré par scripts/i18n.mjs (npm run i18n) à partir de fr.json et en.json : ne pas modifier. */
import en from "./en.json";
import fr from "./fr.json";

export const namespace = "livrables";
export const resources = { fr, en };

declare module "i18next" {
  interface ResourceNamespaceMap {
    livrables: {
      widgets: {
        deliverablesToValidate: {
          name: "Livrables à valider";
          description: "Documents produits par le cabinet, en attente de votre validation.";
          title: "Livrables à valider";
          soon: "L’écran des livrables arrive bientôt : vous pourrez y consulter et valider les documents préparés par votre cabinet.";
        };
      };
    };
  }
}
