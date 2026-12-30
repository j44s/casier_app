/* Fichier généré par scripts/i18n.mjs (npm run i18n) à partir de fr.json et en.json : ne pas modifier. */
import en from "./en.json";
import fr from "./fr.json";

export const namespace = "informations";
export const resources = { fr, en };

declare module "i18next" {
  interface ResourceNamespaceMap {
    informations: {
      page: {
        title: "Informations légales";
        description: "Qui édite et héberge Casier, les conditions d’utilisation, l’usage de vos données personnelles, les cookies et nos certifications.";
      };
      tabs: {
        mentions: "Mentions légales";
        cgu: "Conditions d’utilisation";
        donnees: "Données personnelles";
        cookies: "Cookies";
        certifications: "Certifications";
      };
      document: {
        versionUpdatedAt: "Version {{version}} · mise à jour le {{date}}";
        updatedAt: "Mise à jour le {{date}}";
        print: "Imprimer";
        toc: "Sommaire";
      };
      mentions: {
        editeur: {
          title: "Éditeur et directeur de la publication";
          p1: "L’application Casier est éditée par :";
          company: "Casier SAS (société fictive de démonstration), au capital de 10 000 €";
          address: "Siège social : 1 rue de l’Exemple, 00000 Ville-Exemple";
          registration: "Immatriculation : RCS Ville-Exemple 000 000 000 (numéro fictif)";
          contact: "Contact : contact@casier.example";
          p2: "Le directeur de la publication est le président de Casier SAS.";
        };
        hebergement: {
          title: "Hébergement";
          p1: "La plateforme et les données sont hébergées en France, dans des centres de données certifiés :";
          platform: "Application : Hébergeur Exemple SAS (fictif), centres de données situés en France";
          data: "Documents et sauvegardes : Stockage Exemple SAS (fictif), deux sites distincts en France, chiffrés au repos";
        };
        conception: {
          title: "Conception et réalisation";
          p1: "L’application a été conçue et développée par les équipes de Casier SAS.";
        };
        propriete: {
          title: "Propriété intellectuelle";
          p1: "La structure de l’application, ses textes, logos, graphismes et logiciels sont la propriété de Casier SAS ou de ses partenaires et sont protégés par le droit de la propriété intellectuelle.";
          p2: "Toute reproduction ou représentation, totale ou partielle, sans autorisation écrite préalable est interdite. Les documents que vous déposez restent votre propriété.";
        };
        liens: {
          title: "Conditions et données personnelles";
          p1: "L’utilisation de l’application est régie par les conditions générales d’utilisation. Le traitement de vos données est décrit dans la politique d’utilisation des données personnelles et dans la politique des cookies (onglets de cette page).";
        };
      };
      cgu: {
        title: "Conditions générales d’utilisation";
        description: "Les conditions générales d’utilisation sont publiées sur le site de notre partenaire. En voici les points essentiels :";
        points: {
          access: "L’accès à Casier est réservé aux personnes invitées par leur entreprise ou leur cabinet comptable.";
          account: "Vos identifiants sont personnels : vous êtes responsable de leur confidentialité et des actions faites avec votre compte.";
          content: "Vous restez propriétaire des documents déposés ; vous garantissez avoir le droit de les partager.";
          liability: "Le service est fourni avec une obligation de moyens ; les interruptions de maintenance sont annoncées à l’avance.";
        };
        external: "Le texte complet s’ouvre dans un nouvel onglet.";
        read: "Lire les CGU";
        newTab: "(nouvel onglet)";
      };
      donnees: {
        definitions: {
          title: "Définitions";
          p1: "Dans cette politique :";
          personal: "Donnée personnelle : toute information se rapportant à une personne identifiée ou identifiable (nom, adresse e-mail, identifiant de connexion…).";
          processing: "Traitement : toute opération portant sur ces données (collecte, enregistrement, consultation, transmission, effacement…).";
          controller: "Responsable du traitement : l’organisme qui détermine pourquoi et comment les données sont traitées.";
        };
        responsable: {
          title: "Responsable du traitement";
          p1: "Casier SAS est responsable des traitements liés à votre compte et au fonctionnement de l’application. Pour les documents déposés dans le coffre d’une entreprise, celle-ci et son cabinet comptable restent responsables de leur contenu ; Casier SAS agit alors comme sous-traitant.";
        };
        finalites: {
          title: "Finalités";
          p1: "Vos données sont utilisées pour :";
          account: "créer et gérer votre compte, vous authentifier ;";
          documents: "conserver, classer et partager les documents de votre entreprise ;";
          exchanges: "permettre les échanges avec votre cabinet (messagerie, e-mails, notifications) ;";
          security: "assurer la sécurité de l’application (journaux de connexion, détection des abus) ;";
          support: "répondre à vos demandes d’assistance.";
        };
        bases: {
          title: "Bases légales";
          contract: "Exécution du contrat : compte, coffre de documents, échanges avec le cabinet.";
          legal: "Obligation légale : conservation des pièces comptables et des journaux de connexion.";
          interest: "Intérêt légitime : sécurité de l’application et amélioration du service.";
          consent: "Consentement : mesure d’audience (voir l’onglet Cookies), que vous pouvez retirer à tout moment.";
        };
        durees: {
          title: "Durées de conservation";
          account: "Compte : pendant toute la durée de l’abonnement de votre entreprise, puis 3 ans.";
          documents: "Documents comptables : 10 ans, durée légale de conservation.";
          logs: "Journaux de connexion : 1 an.";
          cookies: "Choix relatif aux cookies : 13 mois, puis il vous est redemandé.";
        };
        destinataires: {
          title: "Destinataires";
          p1: "Vos données ne sont accessibles qu’aux personnes habilitées de votre entreprise et de votre cabinet comptable, et aux équipes de Casier SAS pour l’assistance et la maintenance. Elles ne sont ni vendues ni transférées hors de l’Union européenne.";
        };
        droits: {
          title: "Vos droits";
          p1: "Conformément au RGPD, vous disposez des droits suivants :";
          access: "accès : obtenir une copie de vos données ;";
          rectification: "rectification : corriger des données inexactes (depuis votre profil) ;";
          erasure: "effacement : demander la suppression de votre compte (droit à l’oubli) ;";
          objection: "opposition et limitation : refuser certains traitements, comme la mesure d’audience ;";
          portability: "portabilité : récupérer vos données dans un format réutilisable.";
        };
        contact: {
          title: "Contact";
          p1: "Pour toute question ou pour exercer vos droits, écrivez au délégué à la protection des données : dpo@casier.example. Une réponse vous est apportée sous un mois.";
          p2: "Si vous estimez que vos droits ne sont pas respectés, vous pouvez saisir l’autorité de contrôle de votre pays (en France, la CNIL).";
        };
        link: {
          title: "Exercer vos droits";
          description: "Téléchargez toutes vos données ou demandez l’effacement de votre compte.";
          action: "Mes données personnelles";
        };
      };
      cookies: {
        definition: {
          title: "Qu’est-ce qu’un cookie ?";
          p1: "Un cookie est un petit fichier enregistré par votre navigateur lors de la visite d’un site. Casier utilise aussi le stockage local du navigateur, soumis aux mêmes règles.";
        };
        utilisation: {
          title: "Cookies utilisés";
          necessary: "Nécessaires : session de connexion, langue, thème, préférences d’affichage. Indispensables au fonctionnement, ils ne demandent pas de consentement.";
          audience: "Mesure d’audience : statistiques anonymes de fréquentation pour améliorer l’application. Ils ne sont déposés qu’avec votre accord.";
          other: "Fonctionnalités tierces et publicité : aucun. Casier n’affiche pas de publicité et ne partage pas votre navigation.";
        };
        duree: {
          title: "Durée et modification du choix";
          p1: "Votre choix est conservé 13 mois. Vous pouvez le modifier à tout moment ci-dessous ; il est redemandé si cette politique change.";
        };
        settings: {
          title: "Vos préférences";
          decidedAt: "Choix enregistré le {{date}}.";
          undecided: "Aucun choix enregistré : seuls les cookies nécessaires sont utilisés.";
          saved: "Préférences enregistrées";
          alwaysOn: "Toujours actifs";
          refuseAll: "Tout refuser";
          acceptAll: "Tout accepter";
          categories: {
            necessaires: {
              title: "Cookies nécessaires";
              description: "Session, langue, thème et préférences d’affichage.";
            };
            audience: {
              title: "Mesure d’audience";
              description: "Statistiques anonymes de fréquentation.";
            };
          };
        };
      };
      certifications: {
        intro: "Casier est audité régulièrement par des organismes indépendants. Certifications en cours de validité (données de démonstration) :";
        since: "Obtenue le";
        validUntil: "Valable jusqu’au";
        items: {
          iso27001: {
            title: "Sécurité de l’information";
            description: "Système de management de la sécurité de l’information couvrant l’hébergement, le développement et l’assistance.";
          };
          archivage: {
            title: "Archivage électronique";
            description: "Conservation des documents garantissant leur intégrité et leur valeur probante dans le temps.";
          };
          pdp: {
            title: "Plateforme de dématérialisation partenaire";
            description: "Immatriculation pour l’émission et la réception des factures électroniques entre entreprises.";
          };
        };
      };
      consent: {
        open: "Gérer les cookies";
        title: "Vos choix sur les cookies";
        text: "Casier utilise des cookies nécessaires à son fonctionnement et, avec votre accord, une mesure d’audience anonyme pour s’améliorer. Une fois connecté, vous pourrez changer d’avis dans « Informations légales ».";
        close: "Fermer (revenir plus tard)";
      };
      widgets: {
        security: {
          name: "Sécurité";
          description: "Le rappel des bonnes pratiques de sécurité.";
          title: "Sécurité de vos informations : soyez vigilants !";
          intro: "Nos équipes ne vous demanderont jamais :";
          payments: "des informations liées à vos règlements (paiements, coordonnées bancaires…) ;";
          credentials: "vos identifiants ou mots de passe.";
          advice: "Si vous recevez une demande suspecte par téléphone ou par e-mail, ne répondez pas et contactez immédiatement votre interlocuteur habituel ou notre service support.";
          priority: "La sécurité de vos données est notre priorité.";
          short: "Nous ne vous demanderons jamais vos identifiants ni vos coordonnées bancaires : en cas de doute, contactez votre interlocuteur habituel.";
        };
        banner: {
          name: "Vos factures fournisseurs";
          description: "Le paiement des factures fournisseurs sur mobile.";
          title: "Vos factures fournisseurs, désormais à portée de main !";
          text: "Gérez et payez vos factures fournisseurs depuis votre mobile.";
        };
      };
    };
  }
}
