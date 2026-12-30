/* Fichier généré par scripts/i18n.mjs (npm run i18n) à partir de fr.json et en.json : ne pas modifier. */
import en from "./en.json";
import fr from "./fr.json";

export const namespace = "nouveautes";
export const resources = { fr, en };

declare module "i18next" {
  interface ResourceNamespaceMap {
    nouveautes: {
      widgets: {
        releases: {
          name: "Nouveautés";
          description: "Les dernières évolutions de l’application.";
          title: "Nouveautés";
        };
      };
    };
  }
}
