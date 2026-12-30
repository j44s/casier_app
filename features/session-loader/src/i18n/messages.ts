/* Fichier généré par scripts/i18n.mjs (npm run i18n) à partir de fr.json et en.json : ne pas modifier. */
import en from "./en.json";
import fr from "./fr.json";

export const namespace = "session-loader";
export const resources = { fr, en };

declare module "i18next" {
  interface ResourceNamespaceMap {
    "session-loader": {
      progress: "Étape {{current}} sur {{total}}";
      signIn: {
        title: "Bonjour {{name}}";
        subtitle: "Nous préparons votre espace.";
        done: "Tout est prêt";
        steps: {
          access: "Vérification de vos accès";
          space: "Chargement de votre espace";
          dashboard: "Préparation du tableau de bord";
        };
      };
      signOut: {
        title: "À bientôt, {{name}}";
        subtitle: "Fermeture de votre session en toute sécurité.";
        done: "Vous êtes déconnecté";
        steps: {
          clean: "Nettoyage et fermeture de la session";
        };
      };
      expired: {
        title: "Votre session a expiré";
        subtitle: "Par sécurité, {{name}}, vous avez été déconnecté après {{minutes}} minutes d’inactivité.";
        done: "Vous êtes déconnecté en toute sécurité";
        steps: {
          clean: "Nettoyage et fermeture de la session";
          redirect: "Préparation de la redirection";
        };
        redirectBefore: "Vous allez être redirigé vers la page de connexion dans";
        redirectSeconds: "{{seconds}} s";
        redirectAfter: ".";
        reconnect: "Se reconnecter maintenant";
      };
      warning: {
        title: "Votre session va expirer";
        before: "Sans activité depuis près de {{minutes}} minutes. Par sécurité, vous serez déconnecté dans";
        after: ".";
        signOut: "Se déconnecter";
        stay: "Rester connecté";
      };
    };
  }
}
