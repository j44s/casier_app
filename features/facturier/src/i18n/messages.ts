/* Fichier généré par scripts/i18n.mjs (npm run i18n) à partir de fr.json et en.json : ne pas modifier. */
import en from "./en.json";
import fr from "./fr.json";

export const namespace = "facturier";
export const resources = { fr, en };

declare module "i18next" {
  interface ResourceNamespaceMap {
    facturier: {
      editor: {
        back: "Ventes";
        saved: "Enregistré dans ce navigateur";
        restart: "Recommencer";
        restarted: "Document remis à zéro";
        number: "Numéro";
        draft: "Brouillon";
        draftHint: "Numéro attribué à la génération";
        issuedOn: "Date d’émission";
        outline: "Sommaire";
        complete: "Complet";
        toComplete: "À compléter";
        readOnly: "Vous n’avez pas le droit de créer de documents de vente.";
        loading: "Chargement du document";
        missing: "À compléter : {{sections}}";
        missingCount_one: "{{count}} section à compléter";
        missingCount_other: "{{count}} sections à compléter";
      };
      sections: {
        emitter: "Émetteur";
        customer: "Client";
        lines: "Produits et services";
        conditions: "Conditions";
      };
      outline: {
        emitter: "Émetteur";
        customer: "Client";
        lines: "Lignes";
        conditions: "Conditions";
      };
      emitter: {
        edit: "Modifier";
        reset: "Reprendre la fiche de l’entreprise";
        hint: "Ces modifications valent pour ce document seulement : la fiche de l’entreprise ne change pas.";
        siret: "SIRET {{siret}}";
        vat: "TVA {{vat}}";
        groups: {
          identity: "Identité";
          contact: "Coordonnées";
          tax: "Fiscalité";
          bank: "Banque";
        };
        fields: {
          siret: "SIRET";
          legalForm: "Forme juridique";
          legalName: "Dénomination sociale";
          tradeName: "Nom commercial";
          address: "Adresse";
          address2: "Complément d’adresse";
          postalCode: "Code postal";
          city: "Ville";
          country: "Pays";
          email: "E-mail";
          phone: "Téléphone";
          vatNumber: "N° de TVA intracommunautaire";
          naf: "Code NAF";
          iban: "IBAN";
          bic: "BIC";
          vatFranchise: "Franchise en base de TVA";
          deee: "Éco-participation DEEE";
          approvedAssociation: "Membre d’une association agréée";
          vatOnDebits: "TVA sur les débits";
        };
        hints: {
          vatNumber: "Obligatoire si vous en avez un.";
          vatFranchise: "Aucune TVA facturée : mention « TVA non applicable, art. 293 B du CGI ».";
          iban: "Obligatoire pour un paiement par virement.";
        };
        required: "À compléter";
        title: "Émetteur du document";
        apply: "Appliquer au document";
        applied: "Émetteur modifié pour ce document";
      };
      customer: {
        add: "Ajouter un client";
        addHint: "Choisissez un client de votre base ou créez-en un.";
        search: "Rechercher un client";
        empty: "Aucun client trouvé";
        create: "Nouveau client";
        change: "Changer de client";
        edit: "Modifier la fiche";
        remove: "Retirer le client";
        customerNumber: "N° client {{number}}";
        siret: "SIRET {{siret}}";
        vat: "TVA {{vat}}";
        created: "Client créé";
        updated: "Fiche du client modifiée";
        required: "Choisissez le client du document.";
      };
      lines: {
        columns: {
          label: "Désignation";
          quantity: "Qté";
          unit: "Unité";
          unitPrice: "P.U. HT";
          discount: "Remise";
          vat: "TVA";
          net: "Montant HT";
        };
        add: "Ajouter une ligne";
        search: "Rechercher un article (code, désignation)";
        noArticle: "Aucun article trouvé";
        freeLine: "Ligne libre";
        newArticle: "Nouvel article";
        articleIssue: "Article incomplet : prix à compléter sur la ligne";
        empty: "Aucune ligne pour l’instant";
        emptyHint: "Ajoutez un article de votre base ou une ligne libre.";
        addDetail: "Ajouter un détail";
        detailPlaceholder: "Détail repris sur le document";
        labelPlaceholder: "Désignation";
        remove: "Supprimer la ligne";
        duplicate: "Dupliquer la ligne";
        actionsFor: "Actions pour la ligne {{label}}";
        untitled: "sans désignation";
        code: "Code {{code}}";
        articleCreated: "Article ajouté à la base";
        removed: "Ligne supprimée";
        errors: {
          label: "Désignation obligatoire";
          quantity: "Quantité supérieure à zéro";
          unitPrice: "Prix à compléter";
          discount: "Entre 0 et 100 %";
        };
        kinds: {
          bien: "Bien";
          service: "Service";
        };
        kindLabel: "Nature de la ligne";
        kindFromArticle: "Nature de l’article : à modifier dans la base article";
        drag: "Déplacer la ligne {{label}} (flèches haut et bas)";
        moveUp: "Monter";
        moveDown: "Descendre";
        moved: "Ligne déplacée en position {{position}}";
      };
      totals: {
        lines: "Sous-total HT";
        globalDiscount: "Remise globale";
        discountError: "Entre 0 et 100 %";
        net: "Total HT";
        vat: "Total TVA";
        gross: "Total TTC";
        toPay: "Net à payer";
        remaining: "Restant à payer";
        paid: "Déjà payé";
      };
      actions: {
        preview: "Aperçu";
        saveDraft: "Enregistrer le brouillon";
        more: "Plus d’actions";
      };
      preview: {
        title: "Aperçu du document";
        draft: "Brouillon";
        print: "Imprimer";
        close: "Fermer l’aperçu";
        issuedOn: "Date d’émission";
        emitter: "Émetteur";
        customer: "Client";
        columns: {
          label: "Désignation";
          quantity: "Qté";
          unit: "Unité";
          unitPrice: "P.U. HT";
          discount: "Rem. %";
          vat: "TVA %";
          net: "Total HT";
        };
        vatTable: {
          rate: "Taux de TVA";
          base: "Base HT";
          amount: "Montant TVA";
        };
        vatFranchise: "TVA non applicable, art. 293 B du CGI.";
        siret: "SIRET : {{value}}";
        vat: "TVA : {{value}}";
        naf: "NAF : {{value}}";
        noCustomer: "Client à choisir";
        noLines: "Aucune ligne";
      };
      paymentMethods: {
        virement: "Virement";
        prelevement: "Prélèvement";
        cheque: "Chèque";
        especes: "Espèces";
        "titre-interbancaire": "Titre interbancaire";
        carte: "Carte bancaire";
        "lettre-de-change": "Lettre de change";
      };
      operations: {
        biens: "Livraison de biens";
        services: "Prestation de services";
        mixte: "Biens et services";
      };
      conditionFields: {
        bankDetails: "Le virement demande l’IBAN et le BIC de l’émetteur sur le document (norme EN 16931).";
        transferUnavailable: "Virement indisponible : ajoutez l’IBAN et le BIC de l’émetteur.";
        completeEmitter: "Compléter l’émetteur";
        operation: "Catégorie de l’opération";
        characters: "{{count}} / {{max}}";
        operationHint: "Déduite des lignes : que des biens, que des services, ou les deux.";
      };
      deliveryAddress: {
        name: "Nom de l’établissement ou du client";
        address: "Adresse";
        postalCode: "Code postal";
        city: "Ville";
        country: "Pays";
        fromCustomer: "Reprendre l’adresse du client";
        required: "À compléter";
        postalCodeInvalid: "Cinq chiffres";
      };
      logo: {
        add: "Ajouter votre logo";
        hint: "PNG, JPG, SVG ou WebP · 2 Mo max";
        change: "Changer";
        remove: "Retirer le logo";
        alt: "Logo de {{name}}";
        saved: "Logo enregistré pour vos prochains documents";
        removed: "Logo retiré de la fiche de l’entreprise";
        tooBig: "Image trop lourde (2 Mo max)";
        badType: "Format non pris en charge : PNG, JPG, SVG ou WebP";
        drop: "Déposez l’image ici";
      };
      blocks: {
        payment: "Paiement";
        paymentRequired: "Choisissez un moyen de paiement";
        delivery: "Livraison";
        otherAddress: "Adresse de livraison différente de celle du client";
        otherAddressShort: "autre adresse";
        addressRequired: "Adresse de livraison à compléter";
        mention: "Mention particulière";
        none: "—";
        validate: "Valider";
        rcp: "Rémunération pour copie privée (RCP)";
        rcpHint: "Acquisition d’un support d’enregistrement uniquement.";
        deliveryDate: "Date de livraison ou d’exécution";
        deliveryDelay: "Délai de livraison ou d’exécution";
        deliveryDelayPlaceholder: "Ex. : trois semaines après acceptation du devis";
        noDate: "date non précisée";
        noDelay: "délai non précisé";
      };
    };
  }
}
