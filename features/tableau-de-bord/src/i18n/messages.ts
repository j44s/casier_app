/* Fichier généré par scripts/i18n.mjs (npm run i18n) à partir de fr.json et en.json : ne pas modifier. */
import en from "./en.json";
import fr from "./fr.json";

export const namespace = "tableau-de-bord";
export const resources = { fr, en };

declare module "i18next" {
  interface ResourceNamespaceMap {
    "tableau-de-bord": {
      page: {
        title: "Tableau de bord";
        description: "{{company}} · mis à jour par le cabinet le {{date}} · données de démonstration";
        period: "Période";
        months_one: "{{count}} mois";
        months_other: "{{count}} mois";
        upload: "Déposer des pièces";
      };
      kpi: {
        revenue: "Chiffre d’affaires";
        expenses: "Charges";
        result: "Résultat";
        cash: "Trésorerie";
        vsPrevious_one: "vs {{count}} mois préc.";
        vsPrevious_other: "vs {{count}} mois préc.";
        vsAgo_one: "vs il y a {{count}} mois";
        vsAgo_other: "vs il y a {{count}} mois";
      };
      cards: {
        cash: {
          title: "Trésorerie en fin de mois";
          subtitle: "Solde des comptes bancaires, en euros";
        };
        revenueExpenses: {
          title: "Chiffre d’affaires et charges par mois";
          subtitle: "Hors taxes, en euros";
        };
        lastYear: {
          title: "Résultat mensuel par rapport à l’an dernier";
          subtitle: "Écart avec le même mois, en euros";
        };
        expenses: {
          title: "Répartition des charges";
          subtitle: "Sur les 12 derniers mois";
        };
        clients: {
          title: "Principaux clients";
          subtitle: "Chiffre d’affaires sur 12 mois";
        };
        delays: {
          title: "Factures clients par délai de paiement";
          subtitle: "Factures réglées sur 12 mois";
        };
        bookkeeping: {
          title: "Tenue comptable";
          subtitle: "Pièces du mois saisies par le cabinet";
          hint: "Déposez les justificatifs manquants pour accélérer la clôture du mois.";
        };
        uploads: {
          title: "Pièces déposées par jour";
          subtitle: "Sur un an";
        };
      };
      charts: {
        month: "Mois";
        percent: "{{value}} %";
        percentSign: " %";
        share: "{{label}} : {{amount}} ({{percent}} %)";
        meter: "{{label}} : {{value}} %";
        lastYear: {
          label: "Écart de résultat avec l’an dernier";
          caption: "Écart avec le même mois de l’an dernier";
          better: "Meilleur que l’an dernier";
          worse: "Moins bon";
          previous: "L’an dernier";
          gap: "Écart";
        };
        delays: {
          label: "Factures par délai de paiement";
          delay: "Délai";
          invoices: "Factures";
          bar_one: "{{label}} : {{count}} facture ({{percent}} %)";
          bar_other: "{{label}} : {{count}} factures ({{percent}} %)";
        };
        uploads: {
          label_one: "{{count}} pièce déposée en {{weeks}} semaines";
          label_other: "{{count}} pièces déposées en {{weeks}} semaines";
          total_one: "{{count}} pièce sur {{weeks}} semaines";
          total_other: "{{count}} pièces sur {{weeks}} semaines";
          less: "Moins";
          more: "Plus";
          count: "Pièces déposées";
        };
      };
      expenseCategories: {
        purchases: "Achats";
        payroll: "Salaires et charges";
        rent: "Loyer";
        subcontracting: "Sous-traitance";
        energy: "Énergie";
        other: "Autres";
      };
      paymentDelays: {
        under30: "Moins de 30 j";
        "30to60": "30 à 60 j";
        "60to90": "60 à 90 j";
        over90: "Plus de 90 j";
      };
    };
  }
}
