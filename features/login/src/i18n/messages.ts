/* Fichier généré par scripts/i18n.mjs (npm run i18n) à partir de fr.json et en.json : ne pas modifier. */
import en from "./en.json";
import fr from "./fr.json";

export const namespace = "login";
export const resources = { fr, en };

declare module "i18next" {
  interface ResourceNamespaceMap {
    login: {
      brand: {
        welcome: "Bienvenue";
        intro: "Connectez-vous pour accéder à vos fichiers et dossiers, en toute sécurité.";
        features: {
          storage: {
            title: "Stockage sécurisé";
            text: "Vos fichiers sont rangés sur un serveur que vous contrôlez, à l’abri des regards.";
          };
          access: {
            title: "Accès maîtrisé";
            text: "Personne d’autre que vous n’accède à votre casier sans votre accord.";
          };
        };
      };
      steps: {
        identifier: {
          title: "Content de vous revoir";
          subtitle: "Commencez par votre adresse e-mail ou votre identifiant.";
        };
        environment: {
          title: "Choisissez un environnement";
          subtitle: "Sur quel environnement souhaitez-vous vous connecter ?";
        };
        role: {
          title: "Choisissez votre rôle";
          subtitle: "Vous avez plusieurs rôles : avec lequel voulez-vous vous connecter ? Vous pourrez changer d’entreprise ensuite.";
        };
        password: {
          title: "Saisissez votre mot de passe";
          subtitle: "Dernière étape avant d’accéder à votre casier.";
        };
      };
      progress: "Étape {{current}} : {{step}}";
      stepper: {
        identifier: "Identifiant";
        environment: "Environnement";
        role: "Rôle";
        password: "Mot de passe";
      };
      expired: {
        title: "Votre session a expiré.";
        text: "Reconnectez-vous pour continuer.";
      };
      editIdentifier: "Modifier l’adresse e-mail";
      changeEnvironment: "Changer d’environnement";
      changeRole: "Changer de rôle";
      identifier: {
        label: "Adresse e-mail ou identifiant";
        placeholder: "vous@exemple.fr ou Ab12Cd";
        error: "Saisissez une adresse e-mail valide ou un identifiant de 6 caractères (lettres et chiffres).";
      };
      environment: {
        label: "Environnement";
        placeholder: "Sélectionnez un environnement";
        loading: "Chargement des environnements…";
        error: "Impossible de charger les environnements.";
        retry: "Réessayer";
        empty: "Aucun environnement disponible. Contactez votre cabinet.";
      };
      password: {
        label: "Mot de passe";
        forgot: "Mot de passe oublié ?";
      };
      error: {
        title: "Identifiant ou mot de passe incorrect";
        description: "Aucun compte ne correspond à ces informations. Vérifiez votre saisie.";
        inline: "Identifiant ou mot de passe incorrect.";
      };
      previousStep: "Étape précédente";
      continue: "Continuer";
      signingIn: "Connexion…";
      signIn: "Se connecter";
      demo: "Démonstration — aucune vérification réelle n’est effectuée.";
      forgot: {
        title: "Mot de passe oublié";
        description: "Indiquez votre adresse e-mail ou votre identifiant pour recevoir un lien de réinitialisation.";
        send: "Envoyer le lien";
        sentTitle: "Demande envoyée";
        sentBefore: "Si un compte correspond à";
        sentAfter: ", vous recevrez un lien pour réinitialiser votre mot de passe.";
        backToLogin: "Retour à la connexion";
      };
      role: {
        label: "Rôle de la session";
      };
    };
  }
}
