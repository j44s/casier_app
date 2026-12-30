/* Fichier généré par scripts/i18n.mjs (npm run i18n) à partir de fr.json et en.json : ne pas modifier. */
import en from "./en.json";
import fr from "./fr.json";

export const namespace = "articles";
export const resources = { fr, en };

declare module "i18next" {
  interface ResourceNamespaceMap {
    articles: {
      page: {
        title: "Articles";
        description: "Base article de {{company}} : produits, prestations, prix HT et taux de TVA.";
      };
      tab: {
        create: "Ajouter un article";
        search: "Rechercher un article";
        count_one: "{{count}} article";
        count_other: "{{count}} articles";
        items: "Articles";
        empty: "Aucun article pour l’instant";
        emptyFiltered: "Aucun article ne correspond aux filtres";
        actionsFor: "Actions pour {{name}}";
        activeFor: "{{name}} actif";
        issue: "Article incomplet";
        created: "Article ajouté";
        updated: "Article modifié";
        deleted: "Article supprimé";
      };
      filters: {
        allKinds: "Tous";
        issues: "En erreur";
      };
      columns: {
        unitPrice: "Prix unitaire HT";
        active: "Actif";
      };
      fields: {
        code: "Code produit";
        kind: "Type du bien";
        label: "Désignation";
        detail: "Détail";
        unitPrice: "Prix unitaire HT";
        vatRate: "Taux de TVA";
        unit: "Unité";
        status: "Statut";
      };
      kinds: {
        bien: "Bien";
        service: "Service";
      };
      kindsPlural: {
        bien: "Biens";
        service: "Services";
      };
      vatRates: {
        normal: "20 % (taux normal)";
        intermediaire: "10 % (taux intermédiaire)";
        reduit: "5,5 % (taux réduit)";
        particulier: "2,1 % (taux particulier)";
        exonere: "0 % (exonéré)";
      };
      units: {
        piece: "Pièce";
        heure: "Heure";
        jour: "Jour";
        forfait: "Forfait";
        kg: "Kilogramme";
        metre: "Mètre";
      };
      status: {
        active: "Actif";
        inactive: "Inactif";
        activeHint: "L’article est proposé sur les nouveaux devis et factures.";
        inactiveHint: "L’article n’est plus proposé ; les documents existants ne changent pas.";
      };
      totals: {
        net: "Montant HT";
        vat: "Montant de TVA";
        gross: "Montant TTC";
      };
      errors: {
        required: "Ce champ est obligatoire";
        duplicate: "Ce code est déjà utilisé";
        tooLong: "Texte trop long";
        invalid: "Montant invalide";
        tooHigh: "Montant trop élevé";
      };
      sheet: {
        createTitle: "Ajouter un article";
        editTitle: "Modifier l’article";
        detailCount: "{{count}} / {{max}}";
      };
    };
  }
}
