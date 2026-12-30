/* Fichier généré par scripts/i18n.mjs (npm run i18n) à partir de fr.json et en.json : ne pas modifier. */
import en from "./en.json";
import fr from "./fr.json";

export const namespace = "journal-caisse";
export const resources = { fr, en };

declare module "i18next" {
  interface ResourceNamespaceMap {
    "journal-caisse": {
      page: {
        title: "Journal de caisse";
        description: "Suivi mensuel et clôture des Z de caisse de {{company}}.";
        settings: "Paramètres";
        today: "Aujourd’hui : {{date}}";
        ttc: "TTC : {{amount}}";
        monthTotal: "Total TTC du mois";
        closedDays: "Caisses clôturées";
        openDays: "À clôturer";
      };
      welcome: {
        title: "Bienvenue dans votre journal de caisse";
        description: "Finalisez le paramétrage ci-dessous pour débloquer le calendrier et la saisie journalière";
        continue: "Configurer le journal";
        noAccess: "Le paramétrage n’est pas encore finalisé. Demandez à un administrateur d’accéder aux paramètres.";
        requirements: {
          register: "Au moins une caisse valide";
          category: "Au moins une catégorie de produit valide";
          cashPayment: "Un moyen de paiement « Espèces » valide";
          cardPayment: "Un moyen de paiement « Carte bancaire » valide";
        };
      };
      legend: {
        closed: "Clôturée";
        open: "En cours";
        missing: "À saisir";
        rest: "Fermeture / Repos";
        locked: "Verrouillée";
      };
      calendar: {
        enter: "Saisir";
        view: "Voir";
        rest: "Fermeture";
        restFor: "Marquer le {{date}} comme fermeture";
        previousMonth: "Mois précédent";
        nextMonth: "Mois suivant";
        register: "Caisse";
        notEntered: "Non saisie";
        closedCount_one: "{{count}} clôturée";
        closedCount_other: "{{count}} clôturées";
        openCount_one: "{{count}} en cours";
        openCount_other: "{{count}} en cours";
        missingCount_one: "{{count}} à saisir";
        missingCount_other: "{{count}} à saisir";
        restCount_one: "{{count}} fermeture";
        restCount_other: "{{count}} fermetures";
        lockedCount_one: "{{count}} verrouillée";
        lockedCount_other: "{{count}} verrouillées";
        lockedBy: "Toutes les caisses sont verrouillées : clôturez d’abord les caisses à partir du {{date}}.";
        openBlockingDay: "Ouvrir le {{date}}";
        nextDayLockedBanner: "Des caisses restent à clôturer à partir du {{date}} pour débloquer leurs journées suivantes.";
        unavailable: "Indisponible";
        beforeFirstClosed: "Antérieur à la première journée clôturée ({{date}}).";
      };
      settings: {
        title: "Paramètres";
        description: "Configurez vos caisses enregistreuses, vos catégories de produits et vos moyens de paiement.";
        back: "Retour au journal de caisse";
        sharedNotice: "Les catégories et moyens de paiement sont communs à toutes les caisses";
        setupIncomplete: "Finalisez ces prérequis pour activer le calendrier et la saisie journalière :";
        tabs: {
          registers: "Caisses";
          categories: "Catégories";
          paymentMethods: "Moyens de paiement";
        };
        registers: {
          add: "Ajouter une caisse";
          empty: "Aucune caisse configurée";
          name: "Nom de caisse";
          accountingCode: "Code comptable";
          journalCode: "Code journal";
          added: "Caisse ajoutée";
          updated: "Caisse modifiée";
          deleted: "Caisse supprimée";
          namePlaceholder: "Ex. : Caisse 1";
          accountingPlaceholder: "531000";
          journalPlaceholder: "CAI";
          summary: {
            active: "Active";
            closedDays: "Jours clôturés";
            categories: "Catégories de produits";
            categoriesLabel: "Catégories";
            activePayments: "Paiements actifs";
            closedShort_one: "clôturé";
            closedShort_other: "clôturés";
            categoriesShort_one: "catégorie";
            categoriesShort_other: "catégories";
            paymentsShort_one: "paiement";
            paymentsShort_other: "paiements";
            viewDetail: "Voir le détail";
          };
        };
        categories: {
          add: "Ajouter une catégorie";
          empty: "Aucune catégorie trouvée";
          name: "Nom de la catégorie de produit";
          vat: "TVA";
          goodsType: "Type du bien";
          accountingCode: "Code comptable";
          analyticCode: "Code analytique";
          added: "Catégorie ajoutée";
          updated: "Catégorie modifiée";
          deleted: "Catégorie supprimée";
          namePlaceholder: "Ex. : Produit 1";
          accountingPlaceholder: "707100";
          analyticPlaceholder: "Optionnel";
        };
        paymentMethods: {
          add: "Ajouter un moyen de paiement";
          empty: "Aucun moyen de paiement trouvé";
          name: "Nom du moyen de paiement";
          kind: "Type";
          accountingCode: "Code comptable";
          journalCode: "Code journal";
          added: "Moyen de paiement ajouté";
          updated: "Moyen de paiement modifié";
          deleted: "Moyen de paiement supprimé";
          namePlaceholder: "Ex. : Cartes bancaires";
          accountingPlaceholder: "511500";
          journalPlaceholder: "BQ";
        };
        goodsTypes: {
          biens: "Biens";
          services: "Services";
        };
        paymentKinds: {
          especes: "Espèces";
          carte: "Carte bancaire";
          cheque: "Chèque";
          virement: "Virement";
          autre: "Autre";
        };
        validation: "Renseignez les champs obligatoires (*).";
      };
      entry: {
        title: "Saisie du {{date}}";
        back: "Retour au journal de caisse";
        restToggle: "Caisse fermée ce jour";
        lockedTitle: "Saisie verrouillée";
        lockedDescription: "La caisse « {{register}} » du {{date}} doit être clôturée (ou en fermeture) avant de pouvoir saisir ce jour.";
        beforeStartTitle: "Saisie indisponible";
        beforeStartDescription: "Tout jour antérieur à la première journée clôturée ({{date}}) est désactivé.";
        openBlockingDay: "Ouvrir le {{date}}";
        status: {
          open: "Non clôturé";
          closed: "Clôturé";
          rest: "Fermeture / Repos";
        };
        openingModal: {
          title: "Fond de caisse initial";
          description: "Saisissez le montant du fond de caisse en début de journée.";
          submit: "Valider";
          backToCalendar: "Retour au calendrier";
          errorRequired: "Saisissez un montant supérieur à 0,00 €.";
          carriedOver: "Prérempli avec le solde réel compté du {{date}} ({{amount}}).";
        };
        sales: {
          title: "Ventes";
          category: "Catégorie";
          vat: "TVA";
          quantity: "Quantité";
          amount: "Montant";
          empty: "Aucune catégorie configurée dans les paramètres.";
        };
        payments: {
          title: "Encaissements";
          method: "Moyen de paiement";
          amount: "Montant";
          quickAdd: "Additionner des montants";
          quickAddHint: "Saisissez un montant par ligne (ex. : 12,50) pour calculer le total.";
          quickAddTotal: "Total calculé";
          apply: "Appliquer";
          empty: "Aucun moyen de paiement configuré dans les paramètres.";
        };
        physical: {
          title: "État de la caisse physique";
          detailTitle: "Détail de la caisse";
          openingBalance: "Solde d’ouverture";
          editOpening: "Modifier le solde d’ouverture";
          cashSales: "+ Espèces saisies";
          movementsTitle: "Mouvements d’espèces";
          outsTab: "Sorties d’espèces ({{amount}})";
          insTab: "Entrées d’espèces ({{amount}})";
          notePlaceholder: "Précision ou justificatif…";
          addNote: "Ajouter une précision";
          summaryTitle: "Récapitulatif des espèces";
          summaryHint: "Pièces et billets présents dans le tiroir.";
          theoreticalBalance: "Solde théorique";
          countedBalance: "Solde réel compté";
          countDrawer: "Compter la caisse";
          variance: "Écart de caisse";
          bills: "Billets";
          coins: "Pièces";
          countTotal: "Total compté";
          useTotal: "Utiliser ce montant";
        };
        movements: {
          bankDeposit: "Dépôt d’espèce en banque";
          supplierPayment: "Paiement fournisseur espèce";
          depositRefund: "Déconsigne";
          tipOut: "Pourboire Sortie";
          personalWithdrawal: "Retrait personnel ou exceptionnel";
          cashContribution: "Apport d’espèces en caisse";
          supplierRefund: "Remboursement fournisseur espèce";
          tipIn: "Pourboire Entrée";
          otherIn: "Autre entrée";
        };
        footer: {
          stepsRemaining_one: "Pour clôturer votre caisse, il reste {{count}} étape";
          stepsRemaining_other: "Pour clôturer votre caisse, il reste {{count}} étapes";
          blockers: {
            missingOpening: "Saisissez le fond de caisse initial.";
            missingCountedCash: "Saisissez le solde réel compté de votre tiroir à espèces.";
            unbalanced: "Le total des ventes doit être égal au total des encaissements.";
          };
          totalSales: "Total Produits / Ventes";
          totalPayments: "Total encaissements";
          noEntry: "Aucune saisie";
          save: "Enregistrer";
          close: "Clôturer la caisse";
          saved: "Saisie enregistrée";
          closed: "Caisse clôturée";
        };
        closedNotice: "Cette journée est clôturée et verrouillée.";
        restNotice: "La caisse est marquée comme fermée ce jour.";
        readOnlyNotice: "Vous consultez cette journée en lecture seule.";
        recap: {
          tab: "Récapitulatif";
          byRegister: "Synthèse par caisse";
          register: "Caisse";
          status: "État";
          opening: "Ouverture";
          sales: "Ventes TTC";
          payments: "Encaissements";
          theoretical: "Théorique";
          counted: "Réel";
          variance: "Écart";
          balanced: "Équilibré";
          unbalanced: "Écart de {{amount}}";
          none: "Non saisie";
          salesByCategory: "Ventes par catégorie";
          paymentsByMethod: "Encaissements par moyen de paiement";
          totalSales: "Total Produits / Ventes";
          totalPayments: "Total encaissements";
          totalVariance: "Écart total de caisse";
          empty: "Aucune saisie enregistrée pour cette journée.";
        };
      };
      widgets: {
        cashJournal: {
          name: "Journal de caisse";
          description: "Total TTC du mois, avancement par caisse et prochaine clôture attendue.";
          title: "Journal de caisse";
          setupPending: "Paramétrage à finaliser";
          setupProgress: "{{done}}/{{total}} prérequis validés";
          registersSubtitle_one: "{{count}} caisse · {{month}}";
          registersSubtitle_other: "{{count}} caisses · {{month}}";
          closedCount_one: "{{count}} clôturée";
          closedCount_other: "{{count}} clôturées";
          openCount_one: "{{count}} en cours";
          openCount_other: "{{count}} en cours";
          lockedCount_one: "{{count}} verrouillée";
          lockedCount_other: "{{count}} verrouillées";
          nextAction: "À clôturer : {{date}}";
          allUpToDate: "Toutes les caisses sont à jour";
          noEntryYet: "Aucune saisie ce mois-ci";
          statusClosed: "Clôturée";
          statusOpen: "En cours · {{date}}";
          statusLocked: "Verrouillée · {{date}}";
          statusToEnter: "À saisir";
        };
      };
    };
  }
}
