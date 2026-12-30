/* Fichier généré par scripts/i18n.mjs (npm run i18n) à partir de fr.json et en.json : ne pas modifier. */
import en from "./en.json";
import fr from "./fr.json";

export const namespace = "devis";
export const resources = { fr, en };

declare module "i18next" {
  interface ResourceNamespaceMap {
    devis: {
      tab: {
        create: "Créer un devis";
        search: "Rechercher un client ou un numéro";
        count_one: "{{count}} devis";
        count_other: "{{count}} devis";
        items: "Devis";
        empty: "Aucun devis pour l’instant";
        emptyFiltered: "Aucun devis ne correspond aux filtres";
        actionsFor: "Actions pour {{name}}";
        unknownClient: "Client supprimé";
        noNumber: "Sans numéro";
        sentOn: "Envoyé le {{date}}";
        deleted: "Brouillon supprimé";
        editDraft: "Reprendre le brouillon";
        noClient: "Client à choisir";
      };
      filters: {
        state: "État du devis";
        drafts: "Brouillons";
        unsent: "Non envoyés";
        states: {
          all: "Tous";
          pending: "En cours";
          accepted: "Accepté";
          refused: "Refusé";
          expired: "Expiré";
        };
      };
      columns: {
        client: "Client";
        issuedOn: "Date d’émission";
        validUntil: "Date d’expiration";
        gross: "Montant TTC";
        state: "État";
      };
      states: {
        draft: "Brouillon";
        pending: "En cours";
        accepted: "Accepté";
        refused: "Refusé";
        expired: "Expiré";
      };
      actions: {
        markSent: "Marquer comme envoyé";
        accept: "Marquer comme accepté";
        refuse: "Marquer comme refusé";
        invoice: "Facturer";
      };
      editor: {
        heading: "Nouveau devis";
        headingDraft: "Brouillon de devis";
        paper: "DEVIS";
        generate: "Générer le devis";
        validity: "Validité";
        validityDays: "{{count}} jours";
        validUntil: "jusqu’au {{date}}";
        generated: "Devis {{number}} généré";
        draftSaved: "Brouillon enregistré";
        notFound: "Ce brouillon n’existe plus";
        notFoundDescription: "Il a peut-être été supprimé ou déjà généré.";
        backToList: "Retour aux devis";
      };
      conditions: {
        mentionPlaceholder: "Ex. : acompte de 30 % à la commande";
      };
      preview: {
        validUntil: "Valable jusqu’au";
        operation: "Type d’opération : {{value}}";
        delay: "Délai de livraison : {{value}}";
        deliveryAddress: "Adresse de livraison : {{value}}";
        payment: "Mode de règlement : {{value}}";
        bank: "IBAN : {{iban}} · BIC : {{bic}}";
        agreement: "Bon pour accord";
        agreementHint: "Date et signature du client, précédées de la mention « Bon pour accord »";
      };
    };
  }
}
