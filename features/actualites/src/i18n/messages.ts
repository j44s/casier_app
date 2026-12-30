/* Fichier généré par scripts/i18n.mjs (npm run i18n) à partir de fr.json et en.json : ne pas modifier. */
import en from "./en.json";
import fr from "./fr.json";

export const namespace = "actualites";
export const resources = { fr, en };

declare module "i18next" {
  interface ResourceNamespaceMap {
    actualites: {
      page: {
        title: "Actualités de votre cabinet";
        backHome: "Retour à l’accueil";
        count_one: "{{count}} actualité";
        count_other: "{{count}} actualités";
        countInPeriod_one: "{{count}} actualité sur la période";
        countInPeriod_other: "{{count}} actualités sur la période";
        filterLabel: "Filtrer par date de création";
        from: "Créées depuis le";
        to: "Créées jusqu’au";
        invalidPeriod: "La date de fin doit suivre la date de début.";
        emptyTitle: "Aucune actualité sur cette période";
        showAll: "Afficher toutes les actualités";
        loadMore: "Charger plus";
        loaded: "{{shown}} sur {{total}}";
      };
      presets: {
        all: "Toutes";
        "30d": "30 derniers jours";
        "3m": "3 derniers mois";
      };
      card: {
        readMore: "Lire le détail";
      };
      conditions: {
        payrollEngagement: "LDM de paie";
      };
      widgets: {
        news: {
          name: "Actualités du cabinet";
          description: "Les dernières actualités publiées par votre cabinet.";
          title: "Actualités de votre cabinet";
          seeAll: "Voir toutes les actualités";
        };
      };
    };
  }
}
