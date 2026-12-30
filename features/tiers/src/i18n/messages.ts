/* Fichier généré par scripts/i18n.mjs (npm run i18n) à partir de fr.json et en.json : ne pas modifier. */
import en from "./en.json";
import fr from "./fr.json";

export const namespace = "tiers";
export const resources = { fr, en };

declare module "i18next" {
  interface ResourceNamespaceMap {
    tiers: {
      roles: {
        client: "Client";
        fournisseur: "Fournisseur";
      };
      tab: {
        create_client: "Créer un client";
        create_fournisseur: "Créer un fournisseur";
        search_client: "Rechercher un client";
        search_fournisseur: "Rechercher un fournisseur";
        count_client_one: "{{count}} client";
        count_client_other: "{{count}} clients";
        count_fournisseur_one: "{{count}} fournisseur";
        count_fournisseur_other: "{{count}} fournisseurs";
        items_client: "Clients";
        items_fournisseur: "Fournisseurs";
        empty_client: "Aucun client pour l’instant";
        empty_fournisseur: "Aucun fournisseur pour l’instant";
        emptyFiltered_client: "Aucun client ne correspond aux filtres";
        emptyFiltered_fournisseur: "Aucun fournisseur ne correspond aux filtres";
        actionsFor: "Actions pour {{name}}";
        view: "Voir la fiche";
        created_client: "Client créé";
        created_fournisseur: "Fournisseur créé";
        updated_client: "Client modifié";
        updated_fournisseur: "Fournisseur modifié";
        deleted_client: "Client supprimé";
        deleted_fournisseur: "Fournisseur supprimé";
        moveTo_client: "Déplacer vers Clients";
        moveTo_fournisseur: "Déplacer vers Fournisseurs";
        movedTo_client: "Déplacé vers Clients";
        movedTo_fournisseur: "Déplacé vers Fournisseurs";
        addRole_client: "Ajouter aussi comme client";
        addRole_fournisseur: "Ajouter aussi comme fournisseur";
        addedRole_client: "Ajouté aussi comme client";
        addedRole_fournisseur: "Ajouté aussi comme fournisseur";
        removeRole_client: "Retirer des Clients";
        removeRole_fournisseur: "Retirer des Fournisseurs";
        removedRole_client: "Retiré des Clients";
        removedRole_fournisseur: "Retiré des Fournisseurs";
      };
      columns: {
        name_client: "Client";
        name_fournisseur: "Fournisseur";
        contact: "Contact";
        address: "Adresse";
      };
      siretShort: "SIRET : {{siret}}";
      sections: {
        identity: "Identité";
        address: "Adresse";
        billing: "Facturation et paiement";
        contact: "Contact";
      };
      fields: {
        roles: "Rôles du tiers";
        kind: "Genre";
        name: "Dénomination sociale / Nom et prénom";
        contact: "Contact";
        siret: "SIREN / SIRET";
        addressingId: "Identifiant d’adressage";
        legalForm: "Statut juridique";
        country: "Pays";
        address: "Adresse";
        postalCode: "Code postal";
        city: "Ville";
        vatNumber: "TVA intracommunautaire";
        customerNumber: "N° de client";
        supplierNumber: "N° de fournisseur";
        paymentMeans: "Moyen de paiement";
        paymentTerms: "Conditions de règlement";
        iban: "IBAN";
        email: "E-mail";
      };
      hints: {
        roles: "Un même tiers peut être à la fois client et fournisseur.";
        siret: "9 chiffres (SIREN) ou 14 (SIRET).";
        addressingId: "Facturation électronique : identifiant dans l’annuaire.";
      };
      errors: {
        required: "Ce champ est obligatoire";
        roles: "Choisir au moins un rôle";
        siret: "9 ou 14 chiffres";
        vatNumber: "Numéro invalide (ex. FR12345678901)";
        email: "Adresse e-mail invalide";
        iban: "IBAN invalide";
      };
      kinds: {
        "entreprise-francaise": "Entreprise française";
        "entreprise-etrangere": "Entreprise étrangère";
        particulier: "Particulier";
        association: "Association";
        administration: "Administration";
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
        createTitle_client: "Créer un client";
        createTitle_fournisseur: "Ajouter un fournisseur";
        editTitle_client: "Modifier le client";
        editTitle_fournisseur: "Modifier le fournisseur";
        choose: "Sélectionner";
        directoryTitle: "Sélectionnez une entreprise depuis notre annuaire";
        directoryPlaceholder: "Rechercher par nom / ville / SIREN / SIRET";
        paymentTermsHint_one: "Échéance : {{count}} jour à compter de la date de facture.";
        paymentTermsHint_other: "Échéance : {{count}} jours à compter de la date de facture.";
      };
    };
  }
}
