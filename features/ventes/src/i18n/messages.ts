/* Fichier généré par scripts/i18n.mjs (npm run i18n) à partir de fr.json et en.json : ne pas modifier. */
import en from "./en.json";
import fr from "./fr.json";

export const namespace = "ventes";
export const resources = { fr, en };

declare module "i18next" {
  interface ResourceNamespaceMap {
    ventes: {
      page: {
        title: "Ventes";
        description: "Devis et factures de {{company}}.";
      };
      tabs: {
        devis: "Devis";
        factures: "Factures";
      };
      widgets: {
        sales: {
          name: "Ventes";
          description: "Montant de vos factures de vente restant à encaisser.";
          title: "Ventes";
          caption: "Solde restant à encaisser";
        };
      };
    };
  }
}
