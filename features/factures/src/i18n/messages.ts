/* Fichier généré par scripts/i18n.mjs (npm run i18n) à partir de fr.json et en.json : ne pas modifier. */
import en from "./en.json";
import fr from "./fr.json";

export const namespace = "factures";
export const resources = { fr, en };

declare module "i18next" {
  interface ResourceNamespaceMap {
    factures: {
      tab: {
        create: "Créer une facture";
        createCredit: "Créer un avoir";
        search: "Rechercher un client ou un numéro";
        count_one: "{{count}} facture";
        count_other: "{{count}} factures";
        items: "Factures";
        empty: "Aucune facture pour l’instant";
        emptyFiltered: "Aucune facture ne correspond aux filtres";
        actionsFor: "Actions pour {{name}}";
        unknownClient: "Client supprimé";
        noNumber: "Sans numéro";
        sentOn: "Envoyée le {{date}}";
        selectAll: "Sélectionner les factures à encaisser de la page";
        select: "Sélectionner {{name}}";
        selected_one: "{{count}} facture sélectionnée";
        selected_other: "{{count}} factures sélectionnées";
        clearSelection: "Effacer la sélection";
        paid_one: "Facture encaissée";
        paid_other: "{{count}} factures encaissées";
        deleted: "Brouillon supprimé";
        editDraft: "Reprendre le brouillon";
        creditFrom: "Créer un avoir";
        noClient: "Client à choisir";
        creditOf: "sur {{number}}";
      };
      filters: {
        state: "État de la facture";
        drafts: "Brouillons";
        amount: "Montant";
        min: "Minimum";
        max: "Maximum";
        states: {
          all: "Tous";
          pending: "À encaisser";
          paid: "Encaissée";
          refused: "Refusée";
        };
      };
      columns: {
        client: "Client";
        invoice: "Facture";
        issuedOn: "Date de facture";
        gross: "Montant TTC";
        state: "État";
      };
      kinds: {
        credit: "Avoir";
      };
      states: {
        draft: "Brouillon";
        pending: "À encaisser";
        paid: "Encaissée";
        refused: "Refusée";
      };
      actions: {
        markSent: "Marquer comme envoyée";
        markPaid: "Marquer comme encaissée";
        markRefused: "Marquer comme refusée";
      };
      editor: {
        heading: "Nouvelle facture";
        headingDraft: "Brouillon de facture";
        headingCredit: "Nouvel avoir";
        headingCreditDraft: "Brouillon d’avoir";
        paper: "FACTURE";
        paperCredit: "AVOIR";
        generate: "Générer la facture";
        generateCredit: "Générer l’avoir";
        generated: "Facture {{number}} générée";
        generatedCredit: "Avoir {{number}} généré";
        draftSaved: "Brouillon enregistré";
        notFound: "Ce brouillon n’existe plus";
        notFoundDescription: "Il a peut-être été supprimé ou déjà généré.";
        backToList: "Retour aux factures";
        toRefund: "Net à rembourser";
        fromQuote: "Repris du devis {{number}}";
        fromLastInvoice: "Conditions reprises de la dernière facture de ce client ({{number}})";
      };
      properties: {
        due: "Échéance";
        dueDays: "jours";
        dueOn: "le {{date}}";
        dueToComplete: "à compléter";
        paid: "Déjà payé";
        paidOf: "sur {{gross}} TTC";
        origin: "Facture d’origine";
        originPick: "Choisir la facture";
        reason: "Motif";
        settlement: "Règlement";
        daysCount_one: "{{count}} jour";
        daysCount_other: "{{count}} jours";
        refunded: "Déjà remboursé";
      };
      dueModes: {
        comptant: "Paiement comptant";
        reception: "À réception (J+7)";
        jours: "Sous X jours";
        date: "Choisir une date";
      };
      conditions: {
        schedule: "Échéancier";
        once: "En une fois";
        several: "En plusieurs fois";
        schedulePlaceholder: "Ex. : 30 % à la commande, le solde à la livraison";
        penalty: "Pénalités de retard";
        penaltyReset: "Rétablir le texte légal";
        penaltyNone: "aucune mention";
        rcpText: "Rémunération pour copie privée incluse.";
        none: "—";
        reasonDetail: "Précision du motif";
        reasonDetailPlaceholder: "Ex. : deux articles retournés le 10/12";
      };
      defaults: {
        latePenalty: "En cas de retard de paiement, une pénalité égale à trois fois le taux d’intérêt légal est exigible dès le lendemain de l’échéance, ainsi qu’une indemnité forfaitaire de 40 € pour frais de recouvrement.";
      };
      errors: {
        dueDays: "Nombre de jours (0 à 999)";
        dueDate: "Date postérieure à la facture";
        deposit: "Au plus le montant TTC";
        schedule: "Décrivez l’échéancier";
        deliveryAddress: "Indiquez l’adresse de livraison";
        origin: "Choisissez la facture d’origine";
        reasonDetail: "Précisez le motif";
        paymentMethod: "Choisissez un moyen de paiement";
      };
      reasons: {
        retour: "Retour de marchandise";
        remise: "Remise ou geste commercial";
        erreur: "Erreur de facturation";
        annulation: "Annulation de la vente";
        autre: "Autre motif";
      };
      settlements: {
        deduction: "Déduction sur une prochaine facture";
        remboursement: "Remboursement";
      };
      preview: {
        due: "Échéance";
        origin: "Facture d’origine";
        operation: "Type d’opération : {{value}}";
        deliveryDate: "Livraison ou exécution : {{value}}";
        deliveryAddress: "Adresse de livraison : {{value}}";
        payment: "Mode de règlement : {{value}}";
        bank: "IBAN : {{iban}} · BIC : {{bic}}";
        dueLine: "Date limite de paiement : {{date}} ({{mode}})";
        schedule: "Échéancier : {{value}}";
        creditOf: "Avoir sur la facture {{number}}";
        reason: "Motif : {{value}}";
        settlement: "Règlement : {{value}}";
      };
      picker: {
        title: "Créer un avoir";
        description: "Choisissez la facture à rectifier : son client et ses lignes sont repris.";
        search: "Rechercher un client ou un numéro";
        empty: "Aucune facture trouvée";
      };
      dueHints: {
        comptant: "Échéance à la date de la facture";
        reception: "Échéance à J+7 de la date de la facture";
        jours: "Échéance à X jours de la date de la facture";
        date: "Échéance à la date de votre choix";
      };
      widgets: {
        invoicesToApprove: {
          name: "Factures à approuver";
          description: "Factures en attente de votre approbation.";
          title: "Factures à approuver";
        };
      };
    };
  }
}
