/* Fichier généré par scripts/i18n.mjs (npm run i18n) à partir de fr.json et en.json : ne pas modifier. */
import en from "./en.json";
import fr from "./fr.json";

export const namespace = "achats";
export const resources = { fr, en };

declare module "i18next" {
  interface ResourceNamespaceMap {
    achats: {
      widgets: {
        purchases: {
          name: "Achats";
          description: "Montant des factures fournisseurs restant à payer.";
          title: "Achats";
          caption: "Solde restant à payer";
        };
      };
      page: {
        title: "Achats";
        description: "Factures fournisseurs de {{company}}.";
      };
      tabs: {
        factures: "Mes factures";
      };
      columns: {
        supplier: "Fournisseur";
        contact: "Contact";
        address: "Adresse";
      };
      siretShort: "SIRET : {{siret}}";
      tab: {
        create: "Créer un fournisseur";
        search: "Rechercher un fournisseur";
        count_one: "{{count}} fournisseur";
        count_other: "{{count}} fournisseurs";
        items: "Fournisseurs";
        empty: "Aucun fournisseur pour l’instant";
        emptyFiltered: "Aucun fournisseur ne correspond aux filtres";
        view: "Voir la fiche";
        deleteOf: "Supprimer {{name}}";
        created: "Fournisseur créé";
        updated: "Fournisseur modifié";
        deleted: "Fournisseur supprimé";
      };
      fields: {
        kind: "Genre";
        name: "Dénomination sociale / Nom et prénom";
        contact: "Contact";
        siret: "SIREN / SIRET";
        legalForm: "Statut juridique";
        country: "Pays";
        address: "Adresse";
        postalCode: "Code postal";
        city: "Ville";
        vatNumber: "TVA intracommunautaire";
        supplierNumber: "N° de fournisseur";
        paymentMeans: "Moyen de paiement";
        paymentTerms: "Conditions de règlement";
        iban: "IBAN";
        email: "E-mail";
      };
      errors: {
        required: "Ce champ est obligatoire";
        siret: "9 ou 14 chiffres";
        vatNumber: "Numéro invalide (ex. FR12345678901)";
        email: "Adresse e-mail invalide";
        iban: "IBAN invalide";
      };
      kinds: {
        "entreprise-francaise": "Entreprise française";
        "entreprise-etrangere": "Entreprise étrangère";
        particulier: "Particulier";
      };
      legalForms: {
        EI: "Entreprise individuelle";
        EIRL: "EIRL";
        EURL: "EURL";
        SARL: "SARL";
        SAS: "SAS";
        SASU: "SASU";
        SA: "SA";
        SCEA: "SCEA";
        GAEC: "GAEC";
        SCI: "SCI";
      };
      paymentMeans: {
        virement: "Virement";
        prelevement: "Prélèvement";
        cheque: "Chèque";
        carte: "Carte bancaire";
        especes: "Espèces";
      };
      paymentTerms: {
        reception: "À réception";
        "30-jours": "30 jours";
        "45-jours-fin-de-mois": "45 jours fin de mois";
        "60-jours": "60 jours";
      };
      sheet: {
        createTitle: "Ajouter un fournisseur";
        editTitle: "Modifier le fournisseur";
        choose: "Sélectionner";
        directoryTitle: "Sélectionnez une entreprise depuis notre annuaire";
        directoryPlaceholder: "Rechercher par nom / ville / SIREN / SIRET";
        paymentTermsHint_one: "Échéance : {{count}} jour à compter de la date de facture.";
        paymentTermsHint_other: "Échéance : {{count}} jours à compter de la date de facture.";
        sections: {
          identity: "Identité";
          address: "Adresse";
          payment: "Paiement";
          contact: "Contact";
        };
      };
      filters: {
        state: "État";
        all: "Tous";
        amount: "Montant";
        min: "Minimum";
        max: "Maximum";
      };
      invoices: {
        count_one: "{{count}} facture";
        count_other: "{{count}} factures";
        items: "Factures";
        search: "Rechercher un fournisseur";
        file: "Facture";
        invoiceDate: "Date de facture";
        amount: "Montant TTC";
        status: "État";
        view: "Voir la facture";
        credit: "Avoir";
        unknownSupplier: "Fournisseur inconnu";
        empty: "Aucune facture fournisseur pour l’instant";
        emptyFiltered: "Aucune facture ne correspond aux filtres";
        statuses: {
          "a-approuver": "À approuver";
          "a-payer": "À payer";
          payee: "Payée";
          refusee: "Refusée";
        };
      };
    };
  }
}
