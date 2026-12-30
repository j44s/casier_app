/* Fichier généré par scripts/i18n.mjs (npm run i18n) à partir de fr.json et en.json : ne pas modifier. */
import en from "./en.json";
import fr from "./fr.json";

export const namespace = "banque";
export const resources = { fr, en };

declare module "i18next" {
  interface ResourceNamespaceMap {
    banque: {
      page: {
        title: "Comptes bancaires";
        description: "Soldes et mouvements des comptes de {{company}}, synchronisés par Bridge.";
        manage: "Gérer mes banques";
        connect: "Connecter une banque";
        syncNow: "Synchroniser";
        syncing: "Synchronisation…";
        syncedAt: "Mis à jour {{when}}";
        income: "Entrées";
        spending: "Sorties";
        toJustify: "À justifier";
        thisMonth: "ce mois-ci";
        allAccounts: "Tous les comptes";
        history: "Solde sur 30 jours";
        debitedFrom: "Débitée sur {{account}}";
        emptyTitle: "Aucune banque connectée";
        emptyText: "Connectez la banque de l’entreprise pour suivre ses comptes et payer vos factures depuis Casier.";
        accounts: "Comptes";
        transactions: "Transactions";
      };
      kinds: {
        courant: "Compte courant";
        epargne: "Épargne";
        carte: "Carte à débit différé";
      };
      status: {
        synced: "Synchronisé";
        reconnect: "À reconnecter";
        error: "Erreur";
      };
      filters: {
        all: "Tous";
        debit: "Débits";
        credit: "Crédits";
        search: "Rechercher par libellé";
        amount: "Montant";
        min: "Min.";
        max: "Max.";
        unmatched: "À justifier";
        clear: "Effacer les filtres";
        results_one: "{{count}} transaction";
        results_other: "{{count}} transactions";
        direction: "Sens";
      };
      list: {
        toJustify: "À justifier";
        justified: "Justifiée";
        empty: "Aucune transaction";
        emptyHint: "Modifiez les filtres ou la période.";
        original: "{{amount}} {{currency}}";
        columns: {
          date: "Date";
          label: "Libellé";
          account: "Compte";
          receipt: "Justificatif";
          amount: "Montant";
        };
        itemLabel: "transactions";
      };
      means: {
        carte: "Carte bancaire";
        virement: "Virement";
        prelevement: "Prélèvement";
        cheque: "Chèque";
        especes: "Espèces";
        frais: "Frais bancaires";
        tip: "Titre interbancaire";
        "lettre-change": "Lettre de change";
      };
      categories: {
        restaurant: "Restaurant";
        transport: "Transport";
        carburant: "Carburant";
        fournisseur: "Fournisseur";
        client: "Client";
        salaires: "Salaires";
        impots: "Impôts et cotisations";
        abonnement: "Abonnements";
        banque: "Banque";
        autre: "Autre";
      };
      detail: {
        title: "Détail de la transaction";
        rawLabel: "Libellé bancaire";
        account: "Compte";
        date: "Date";
        means: "Moyen";
        category: "Catégorie";
        original: "Montant d’origine";
        rate: "1 {{currency}} = {{rate}} €";
        receipt: "Justificatif";
        noReceipt: "Aucun justificatif rapproché.";
        receiptHint: "Les paiements faits depuis une facture sont rapprochés automatiquement.";
        unmatch: "Retirer le rapprochement";
        unmatched: "Rapprochement retiré";
        note: "Note";
        notePlaceholder: "Ex. : repas client, à refacturer…";
        saveNote: "Enregistrer la note";
        noteSaved: "Note enregistrée";
      };
      settings: {
        title: "Gestion de mes banques";
        description: "Connexions bancaires, IBAN des fournisseurs et paiements de {{company}}.";
        back: "Retour aux comptes";
        tabs: {
          banks: "Banques";
          ibans: "IBAN fournisseurs";
          payments: "Paiements";
        };
        banks: {
          add: "Connecter une banque";
          sync: "Synchronisation automatique";
          lastSync: "Dernière mise à jour {{when}}";
          remove: "Retirer la banque";
          removeTitle: "Retirer {{bank}} ?";
          removeText: "Ses comptes et leurs transactions ne seront plus affichés dans Casier. Vous pourrez la reconnecter plus tard.";
          removed: "{{bank}} retirée";
          reconnect: "Reconnecter";
          reconnectHint: "Le consentement Bridge a expiré : reconnectez la banque pour reprendre la synchronisation.";
          accounts_one: "{{count}} compte";
          accounts_other: "{{count}} comptes";
          empty: "Aucune banque connectée.";
        };
        ibans: {
          add: "Ajouter un IBAN";
          party: "Fournisseur";
          iban: "IBAN";
          addedAt: "Ajouté {{when}}";
          show: "Afficher l’IBAN";
          hide: "Masquer l’IBAN";
          remove: "Supprimer";
          removed: "IBAN de {{party}} supprimé";
          empty: "Aucun IBAN enregistré. Ils s’ajoutent aussi au paiement d’une facture.";
          dialogTitle: "Nouvel IBAN fournisseur";
          saved: "IBAN de {{party}} enregistré";
        };
        payments: {
          defaultAccount: "Compte de paiement par défaut";
          defaultAccountHint: "Proposé en premier pour payer une facture.";
          none: "Aucun";
          means: "Moyens de paiement proposés";
          meansHint: "Choix proposés pour déclarer un paiement fait en dehors de Casier.";
          autoMatch: "Rapprocher automatiquement";
          autoMatchHint: "Un paiement fait depuis une facture est relié à la transaction bancaire.";
          saved: "Réglages enregistrés";
        };
      };
      connect: {
        title: "Connecter une banque";
        search: "Saisissez le nom de votre banque";
        noBank: "Aucune banque ne correspond.";
        connecting: "Connexion à {{bank}}…";
        connectingHint: "Bridge vous redirige vers votre banque pour autoriser l’accès en lecture à vos comptes.";
        connected: "{{bank}} est connectée";
        secure: "Connexion sécurisée par Bridge, agréé par l’ACPR";
        save: "Enregistrer la banque";
      };
      payment: {
        invoice: "Facture {{number}}";
        remaining: "Reste à payer";
        remaining_receivable: "Reste à encaisser";
        total: "Montant TTC";
        paid: "Déjà payé";
        paid_receivable: "Déjà encaissé";
        issued: "Émise le";
        due: "Échéance";
        noDate: "Aucune date";
        back: "Retour";
        cancel: "Annuler";
        secure: "Paiement 100 % sécurisé";
        declare: {
          title: "Déclarer un paiement";
          title_receivable: "Déclarer un encaissement";
          date: "Date de paiement";
          date_receivable: "Date d’encaissement";
          amount: "Montant déclaré";
          means: "Type de paiement";
          means_receivable: "Moyen d’encaissement";
          comment: "Commentaire (facultatif)";
          submit: "Déclarer";
          saving: "Enregistrement…";
          done: "Paiement de {{amount}} déclaré";
          done_receivable: "Encaissement de {{amount}} déclaré";
        };
        errors: {
          required: "Obligatoire";
          invalid: "Montant invalide";
          zero: "Le montant doit être positif";
          tooHigh: "Supérieur au reste à payer ({{max}})";
          tooHigh_receivable: "Supérieur au reste à encaisser ({{max}})";
          future: "La date ne peut pas être dans le futur";
          tooLong: "{{max}} caractères au plus";
        };
        bridge: {
          title: "Payer la facture";
          motif: "Motif (visible par le bénéficiaire)";
          account: "Compte à débiter";
          balance: "Solde {{amount}}";
          addBank: "Ajouter une banque";
          noAccount: "Aucun compte ne peut émettre de virement : connectez une banque.";
          iban: "IBAN du fournisseur";
          addIban: "Ajouter l’IBAN fournisseur";
          changeIban: "Modifier";
          ibanAlert: "Veuillez vérifier attentivement que l’IBAN correspond à celui indiqué sur la facture.";
          ibanLabel: "Saisissez l’IBAN de {{party}}";
          ibanInvalid: "IBAN invalide : vérifiez la saisie.";
          saveIban: "Enregistrer l’IBAN";
          pay: "Payer {{amount}}";
          insufficient: "Solde insuffisant sur ce compte.";
          toPay: "Facture à payer";
          steps: {
            connect: "Connexion à la banque";
            auth: "Authentification";
            execute: "Paiement";
          };
          redirect: "Connexion à votre banque…";
          redirectHint: "Bridge vous redirige vers votre banque pour valider le virement.";
          sca: "Authentification forte";
          scaHint: "Saisissez le code à 6 chiffres envoyé par votre banque.";
          scaDemo: "Code de démonstration : {{code}}";
          scaInvalid: "Code incorrect.";
          confirm: "Valider le virement";
          processing: "Paiement en cours…";
          processingHint: "Votre banque exécute le virement de {{amount}}.";
          done: "Paiement envoyé";
          doneHint: "{{amount}} vers {{party}}. La facture est marquée payée et le débit rapproché.";
          backToInvoice: "Retour à la facture";
        };
      };
      widgets: {
        bankAccounts: {
          name: "Comptes bancaires";
          description: "Solde de l’ensemble de vos comptes bancaires.";
          title: "Comptes bancaires";
          caption: "Solde de vos comptes";
        };
      };
    };
  }
}
