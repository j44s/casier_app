/* Fichier généré par scripts/i18n.mjs (npm run i18n) à partir de fr.json et en.json : ne pas modifier. */
import en from "./en.json";
import fr from "./fr.json";

export const namespace = "profil";
export const resources = { fr, en };

declare module "i18next" {
  interface ResourceNamespaceMap {
    profil: {
      title: "Mon profil";
      tabs: {
        profile: "Mon profil";
        favorite: "Entreprise favorite";
        access: "Mes accès";
      };
      fields: {
        firstName: "Prénom";
        lastName: "Nom";
        role: "Rôle";
        jobTitle: "Fonction";
        email: "Adresse e-mail";
        phone: "Téléphone";
        required: "{{label}} obligatoire";
      };
      personal: {
        title: "Informations personnelles";
        description: "Votre nom apparaît dans l’application et dans les échanges avec le cabinet. Le rôle est attribué par le cabinet et ne se modifie pas ici.";
      };
      contact: {
        title: "Coordonnées";
        description: "Utilisées pour vous contacter et vous envoyer les notifications par e-mail.";
        emailHint: "Un lien de confirmation sera envoyé à la nouvelle adresse.";
        invalidPhone: "Numéro invalide (ex. +33 6 12 34 56 78)";
        confirmEmail: "Confirmez votre nouvelle adresse";
        confirmEmailSent: "Un lien a été envoyé à {{email}} (simulation).";
      };
      editable: {
        saved: "{{section}} : modifications enregistrées";
      };
      hero: {
        editPhoto: "Modifier la photo de profil";
        changePhoto: "Changer la photo";
        importPhoto: "Importer une photo";
        deletePhoto: "Supprimer la photo";
        photoDeleted: "Photo supprimée";
        photoUpdated: "Photo de profil mise à jour";
        notAnImage: "Choisissez une image (JPG, PNG, WebP…)";
        tooHeavy: "Image trop lourde (5 Mo maximum)";
        cannotSave: "Impossible d’enregistrer la photo dans ce navigateur";
        unreadable: "Cette image n’a pas pu être lue";
      };
      preferences: {
        title: "Préférences";
        description: "Enregistrées dès que vous les modifiez.";
        language: "Langue de l’interface";
        languageDescription: "S’applique à toute l’application, sur ce compte.";
        languageSaved: "Langue enregistrée";
        monthlySummary: "Récapitulatif mensuel";
        monthlySummaryDescription: "Un e-mail par mois avec l’activité de vos entreprises.";
        monthlySummaryLabel: "Recevoir le récapitulatif mensuel par e-mail";
        monthlySummaryOn: "Récapitulatif mensuel activé";
        monthlySummaryOff: "Récapitulatif mensuel désactivé";
      };
      security: {
        title: "Sécurité";
        description: "Protégez l’accès à vos fichiers.";
        password: "Mot de passe";
        changedSince: "Modifié {{since}}";
        changePassword: "Changer le mot de passe";
        sessions: "Sessions actives";
        signOutOthers: "Déconnecter les autres sessions";
        othersSignedOut: "Autres sessions déconnectées";
        thisBrowser: "Ce navigateur";
        activeNow: "Actif maintenant";
        currentSession: "Session actuelle";
        signOut: "Déconnecter";
        signedOut: "{{device}} déconnecté";
        timeout: "Expiration de la session";
        timeoutDescription: "Déconnexion automatique après {{minutes}} minutes sans activité ; chaque action relance le délai.";
        remainingTitle: "Temps restant avant la déconnexion automatique";
        expiresIn: "Expire dans {{remaining}}";
        test: "Test";
        testDescription: "Simuler la fin de la session, sans attendre.";
        warn: "Avertir ({{seconds}} s)";
        expireNow: "Faire expirer maintenant";
        passwordChanged: "Mot de passe modifié";
      };
      password: {
        stayConnected: "Vous resterez connecté sur cet appareil.";
        current: "Mot de passe actuel";
        next: "Nouveau mot de passe";
        confirm: "Confirmer le nouveau mot de passe";
        currentRequired: "Saisissez votre mot de passe actuel";
        invalid: "Le nouveau mot de passe ne respecte pas les règles";
        same: "Le nouveau mot de passe doit être différent de l’actuel";
        mismatch: "Les deux mots de passe ne correspondent pas";
      };
      twoFactor: {
        title: "Double authentification";
        enabled: "Activée";
        disabled: "Désactivée";
        description: "Un code à usage unique vous est demandé en plus du mot de passe à chaque connexion.";
        enable: "Activer";
        disable: "Désactiver";
        method: "Méthode";
        appMethod: "Application d’authentification";
        smsTo: "SMS au {{phone}}";
        enabledOn: "activée le {{date}}";
        backupCodes: "Codes de secours";
        remaining_one: "{{count}} code restant";
        remaining_other: "{{count}} codes restants";
        regenerate: "Générer de nouveaux codes";
        enabledToast: "Double authentification activée";
        disabledToast: "Double authentification désactivée";
        newCodesTitle: "Nouveaux codes de secours";
        newCodesDescription: "Les anciens codes ne fonctionnent plus. Conservez ceux-ci en lieu sûr.";
        disableTitle: "Désactiver la double authentification ?";
        disableDescription: "Votre compte ne sera plus protégé que par votre mot de passe. Les codes de secours seront supprimés.";
        qr: "QR code à scanner";
        code: "Code à 6 chiffres";
        codesCopied: "Codes copiés";
        downloadTxt: "Télécharger (.txt)";
        fileHeader: "Codes de secours Casier";
        fileName: "casier-codes-de-secours.txt";
        setupTitle: "Activer la double authentification";
        step: "Étape {{step}} sur 3 · {{name}}";
        steps: {
          method: "Méthode";
          verify: "Vérification";
          codes: "Codes de secours";
        };
        appText: "Google Authenticator, Microsoft Authenticator, 1Password… Recommandé.";
        sms: "SMS";
        smsText: "Un code envoyé au {{phone}}.";
        smsNeedsPhone: "Ajoutez d’abord un téléphone à votre profil.";
        scan: "Scannez ce QR code avec votre application, ou saisissez la clé à la main.";
        copyKey: "Copier la clé";
        keyCopied: "Clé copiée";
        enterCode: "Saisissez ensuite le code à 6 chiffres affiché par l’application :";
        smsSent: "Un code à 6 chiffres vient d’être envoyé au";
        demo: "Démonstration : n’importe quel code à 6 chiffres est accepté.";
        codesKept: "J’ai conservé mes codes de secours";
        continue: "Continuer";
        verify: "Vérifier";
        keepCodes_app: "Gardez ces codes en lieu sûr : chacun permet de vous connecter une fois si vous n’avez plus accès à votre application.";
        keepCodes_sms: "Gardez ces codes en lieu sûr : chacun permet de vous connecter une fois si vous n’avez plus accès à votre téléphone.";
      };
      summary: {
        completion: "Profil complété";
        complete: "Votre profil est complet.";
        incomplete: "Complétez votre profil pour faciliter les échanges avec le cabinet.";
        completedAt: "Profil complété à {{value}} %";
        checklist: {
          photo: "Photo de profil";
          jobTitle: "Fonction";
          phone: "Téléphone";
          twoFactor: "Double authentification activée";
          password: "Mot de passe changé depuis moins de 6 mois";
        };
        account: "Compte";
        environment: "Environnement";
        memberSince: "Membre depuis";
        rolesByCompany: "Rôle par entreprise";
        access: "Mes accès";
        accessGroups: {
          common: "Communs à tous";
          role: "Réservés au rôle {{role}}";
        };
        notGranted: "Non accordé";
        rightsOf: "Droits sur {{service}}";
        rightDenied: "{{right}} : non accordé";
        accessHelp: "Vos accès sont gérés par votre cabinet. Pour en obtenir un nouveau, contactez votre interlocuteur.";
      };
      favorite: {
        title: "Entreprise favorite";
        description: "Elle s’ouvre automatiquement dans l’espace entreprise et apparaît en tête de liste.";
        search: "Rechercher une entreprise…";
        searchLabel: "Rechercher une entreprise";
        noMatch: "Aucune entreprise ne correspond à « {{query}} ».";
        files_one: "{{count}} fichier";
        files_other: "{{count}} fichiers";
        chosen: "{{name}} est votre entreprise favorite";
        removed: "Entreprise favorite retirée";
        yours: "Votre favorite";
        perks: {
          opened: "Ouverte à la connexion";
          first: "En tête de la liste des entreprises";
          star: "Signalée par une étoile";
        };
        remove: "Retirer le favori";
        none: "Aucune entreprise favorite : la première entreprise de la liste s’ouvre par défaut.";
        switchHint: "Vous pouvez toujours changer d’entreprise depuis le haut de la barre latérale ; votre favorite ne change pas.";
      };
      access: {
        description: "Consultez les services et permissions accordés à votre compte pour l’entreprise active.";
        editDescription: "Activez ou désactivez les services et permissions, puis enregistrez vos modifications.";
        search: "Rechercher un accès…";
        searchLabel: "Rechercher un accès";
        noMatch: "Aucun accès ne correspond à « {{query}} ».";
        roleRights: "Droits du rôle";
        saved: "Droits d’accès enregistrés";
        ownAdminLock: "Verrouillé pour votre compte";
        summaryTitle: "Résumé";
        stats: {
          full: "Accès complets";
          partial: "Accès partiels";
          none: "Non accordés";
        };
        levels: {
          full: "Accordé";
          partial: "Partiel";
          none: "Non accordé";
        };
      };
    };
  }
}
