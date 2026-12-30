/* Fichier généré par scripts/i18n.mjs (npm run i18n) à partir de fr.json et en.json : ne pas modifier. */
import en from "./en.json";
import fr from "./fr.json";

export const namespace = "trousseau";
export const resources = { fr, en };

declare module "i18next" {
  interface ResourceNamespaceMap {
    trousseau: {
      page: {
        title: "Trousseau";
        loading: "Chargement du trousseau";
        lock: "Verrouiller";
        add: "Ajouter un mot de passe";
        firmName: "le cabinet";
        deleted: "« {{site}} » supprimé";
        added: "Mot de passe ajouté";
        updated: "Modifications enregistrées";
        confirmTitle: "Supprimer « {{site}} » ?";
        confirmShared: "Ce mot de passe est partagé : il disparaîtra aussi pour les personnes qui y ont accès.";
        confirmPersonal: "Ce mot de passe sera retiré de votre trousseau.";
      };
      session: {
        announce: "Le temps de session est de {{minutes}} min en cas d’inactivité.";
        announceText: "Passé ce délai, le code de sécurité vous sera à nouveau demandé.";
        locked: "Trousseau verrouillé";
        expiredText: "Aucune activité depuis {{minutes}} minutes.";
        timerHint: "Toute activité sur la page relance le délai.";
        lockIn: "Verrouillage dans";
      };
      unlock: {
        title: "Code de sécurité";
        blockedTitle: "Code de sécurité bloqué";
        text: "Pour accéder à l’espace sécurisé du trousseau, saisissez votre code à {{length}} chiffres.";
        blockedText: "Après {{attempts}} essais incorrects, le code est bloqué pour protéger vos mots de passe. Réinitialisez-le pour accéder de nouveau au trousseau.";
        expired: "Le temps de session de {{minutes}} minutes a été dépassé.";
        expiredText: "Le trousseau s’est verrouillé faute d’activité.";
        reset: "Réinitialiser mon code";
        label: "Code de sécurité";
        wrong_one: "Code incorrect · {{count}} essai restant";
        wrong_other: "Code incorrect · {{count}} essais restants";
        unlocked: "Déverrouillé";
        forgot: "J’ai oublié ou bloqué mon code de sécurité";
      };
      reset: {
        title: "Vous avez oublié ou bloqué votre code ?";
        text: "Réinitialisez-le en quelques instants pour accéder de nouveau au trousseau.";
        steps: "Étapes de la réinitialisation";
        step: {
          identify: {
            title: "Identification";
            text: "Code reçu par e-mail";
          };
          code: {
            title: "Nouveau code";
            text: "6 chiffres, confirmés";
          };
          done: {
            title: "C’est prêt";
            text: "Trousseau déverrouillé";
          };
        };
        sent: "E-mail envoyé à {{email}}";
        sentDemo: "Démonstration : votre code d’identification est {{code}}.";
        expired: "Ce code a expiré. Demandez-en un nouveau.";
        wrong: "Code d’identification incorrect.";
        send: "Recevoir le code par e-mail";
        label: "Code d’identification reçu par e-mail";
        spam: "Pensez à regarder dans vos courriers indésirables.";
        resendIn: "Renvoyer le code dans {{seconds}} s";
        resend: "Renvoyer le code";
        saved: "Votre nouveau code est enregistré";
        savedText: "Utilisez-le désormais pour ouvrir le trousseau.";
        open: "Ouvrir le trousseau";
        back: "Retour au code de sécurité";
        willSendTo: "Nous allons envoyer un code d’identification à";
        validFor: "Il est valable {{minutes}} minutes.";
        enterSentTo: "Saisissez le code envoyé à";
      };
      setup: {
        title: "Créez votre code de sécurité";
        text: "Ce code à {{length}} chiffres protège votre trousseau. Il vous sera demandé à chaque ouverture et après {{minutes}} minutes d’inactivité.";
        steps: "Étapes";
        choose: "Choisir";
        confirm: "Confirmer";
        enterNew: "Saisissez votre nouveau code";
        enterAgain: "Saisissez-le une seconde fois";
        newLabel: "Nouveau code de sécurité";
        confirmLabel: "Confirmation du code de sécurité";
        confirmHint: "Pour être sûr de ne pas vous tromper.";
        mismatch: "Les deux codes ne correspondent pas. Recommencez.";
        rules: "Règles du code";
        rule: {
          length: "6 chiffres";
          repeated: "Pas un seul chiffre répété";
          sequence: "Pas de suite (123456…)";
          pattern: "Pas de motif répété (121212…)";
        };
        weak: {
          length: "Le code doit contenir 6 chiffres.";
          repeated: "Évitez un code fait d’un seul chiffre répété.";
          sequence: "Évitez les suites de chiffres (123456, 654321…).";
          pattern: "Évitez les motifs répétés (121212, 123123…).";
        };
        change: "Changer de code";
        neverClear: "Le code n’est jamais enregistré en clair.";
      };
      pin: {
        show: "Afficher le code";
        hide: "Masquer le code";
      };
      strength: {
        label: "Force : {{level}}";
        veryWeak: "Très faible";
        weak: "Faible";
        fair: "Moyen";
        good: "Bon";
        excellent: "Excellent";
      };
      copy: {
        login: "Copier identifiant";
        password: "Copier mot de passe";
        loginDone: "Identifiant copié";
        passwordDone: "Mot de passe copié";
      };
      share: {
        owners: "Mot de passe entreprise";
        personal: "Personnel";
        firm: "Partagé avec le cabinet";
        firmWith: "Partagé avec {{firm}}";
        vaultOwners: "Propriétaires du coffre";
      };
      fields: {
        url: "Adresse";
        login: "Identifiant";
        password: "Mot de passe";
        comment: "Commentaire";
        showPassword: "Afficher le mot de passe";
        hidePassword: "Masquer le mot de passe";
      };
      sheet: {
        createTitle: "Ajouter un mot de passe";
        editTitle: "Modifier « {{site}} »";
        createText: "Enregistrez un accès dans le trousseau sécurisé.";
        editText: "Les modifications sont visibles par les personnes avec qui il est partagé.";
        submitCreate: "Ajouter le mot de passe";
        noUrl: "Aucune adresse";
        weak: "Mot de passe faible";
        reused: "Mot de passe réutilisé";
        weakAndReusedText: "Il est facile à deviner et sert aussi pour un autre site. Changez-le en priorité.";
        weakText: "Il est facile à deviner : utilisez « Générer » pour en créer un solide.";
        reusedText: "Il sert aussi pour un autre site : si l’un fuit, l’autre est exposé.";
        access: "Accès";
        added: "Ajouté le {{date}}";
        modified: "modifié le {{date}}";
      };
      form: {
        required: "Les champs marqués d’un * sont obligatoires.";
        site: "Site";
        account: "Compte";
        access: "Accès";
        siteName: "Nom du site *";
        sitePlaceholder: "Ex. Urssaf";
        urlPlaceholder: "www.nomdusite.fr";
        loginPlaceholder: "identifiant@mail.com";
        password: "Mot de passe *";
        passwordPlaceholder: "Saisissez ou générez un mot de passe";
        generate: "Générer";
        commentPlaceholder: "Ajouter un commentaire";
        ownersText: "Partagé avec les propriétaires du coffre. Sinon, il reste personnel.";
        firmText: "Les collaborateurs du cabinet pourront le consulter.";
        errors: {
          site: "Indiquez le nom du site.";
          url: "Adresse invalide (ex. www.nomdusite.fr).";
          password: "Indiquez le mot de passe.";
        };
      };
      table: {
        health: "Santé du trousseau";
        healthExcellent: "Excellent, rien à signaler.";
        healthFair: "Quelques mots de passe à renforcer.";
        healthPoor: "Plusieurs mots de passe sont à changer.";
        cards: {
          all: {
            label: "Mots de passe";
            hint: "Tout le trousseau";
          };
          weak: {
            label: "Faibles";
            hint: "Faciles à deviner";
          };
          reused: {
            label: "Réutilisés";
            hint: "Même mot de passe sur plusieurs sites";
          };
          firm: {
            label: "Partagés avec le cabinet";
            hint: "Visibles par vos collaborateurs";
          };
        };
        count_one: "{{count}} mot de passe";
        count_other: "{{count}} mots de passe";
        search: "Site, adresse, identifiant, commentaire";
        share: "Partage";
        site: "Site";
        strength: "Force";
        modified: "Modifié";
        open: "Ouvrir {{site}}";
        reused: "Réutilisé";
        reusedHint: "Mot de passe utilisé sur plusieurs sites";
        actionsFor: "Actions pour {{site}}";
        view: "Voir la fiche";
        copyPassword: "Copier le mot de passe";
        openSite: "Ouvrir le site";
        itemLabel: "Mots de passe";
        notFound: "Aucun mot de passe trouvé";
        empty: "Votre trousseau est vide";
        onDemand: "Les mots de passe ne s’affichent qu’à la demande, dans la fiche.";
      };
    };
  }
}
