/* Fichier généré par scripts/i18n.mjs (npm run i18n) à partir de fr.json et en.json : ne pas modifier. */
import en from "./en.json";
import fr from "./fr.json";

export const namespace = "system-status";
export const resources = { fr, en };

declare module "i18next" {
  interface ResourceNamespaceMap {
    "system-status": {
      kinds: {
        offline: {
          label: "Hors ligne";
          title: "Connexion internet interrompue";
          description: "Vos dernières modifications restent enregistrées localement et seront reprises au retour du réseau.";
        };
        maintenance: {
          label: "Maintenance";
          title: "Maintenance en cours";
          description: "L'application est temporairement indisponible pendant une opération de maintenance.";
        };
        incident: {
          label: "Incident";
          title: "Service temporairement perturbé";
          description: "Certaines actions peuvent échouer. Nos équipes travaillent au rétablissement.";
        };
        degraded: {
          label: "Dégradé";
          title: "Ralentissements détectés";
          description: "Le temps de réponse de certains services est actuellement supérieur à la normale.";
        };
        updating: {
          label: "Mise à jour";
          title: "Nouvelle version disponible";
          description: "Rechargez la page pour appliquer la mise à jour et profiter des derniers correctifs.";
        };
      };
      actions: {
        retry: "Réessayer";
        reload: "Recharger";
        dismiss: "Masquer";
        details: "Voir le détail";
        hideDetails: "Masquer le détail";
        showAll: "Tout afficher";
      };
      summary: {
        allOperational: "Tous les services fonctionnent";
        otherServicesOperational: "Autres services opérationnels";
        statusButtonLabel: "État du système";
        servicesTitle: "État des services";
        issueCount_one: "{{count}} perturbation en cours";
        issueCount_other: "{{count}} perturbations en cours";
        since: "Depuis {{time}}";
      };
      services: {
        api: "API principale";
        auth: "Authentification";
        documents: "Fichiers et coffre-fort";
        cashJournal: "Journal de caisse";
        mail: "Messagerie";
      };
      test: {
        badge: "Test";
        title: "État du système";
        description: "Écran réservé au développement (NEXT_PUBLIC_SESSION_TEST_TOOLS=true) pour prévisualiser l’option D hybride avec des alertes prêtes à l’emploi ou personnalisées.";
        resetAll: "Tout réinitialiser";
        activeCount_zero: "Aucune alerte active";
        activeCount_one: "{{count}} alerte active";
        activeCount_other: "{{count}} alertes actives";
        activate: "Activer";
        replace: "Remplacer";
        deactivate: "Retirer";
        deactivateCombined: "Retirer le combiné";
        active: "Actif";
        islandSection: {
          title: "Dynamic Island";
          singleStateBadge: "1 état maximum";
          description: "Pilule animée dédiée aux états globaux. Activer un autre état remplace celui affiché.";
          current: "État affiché : {{label}}";
          idle: "Aucun état affiché";
          ruleCentered: "Centrée sur la barre d’application";
          ruleFitContent: "Largeur ajustée au contenu";
          ruleSingle: "Un seul état à la fois";
          ruleAnimated: "Dépliage animé (Échap pour refermer)";
          networkOnline: "Réseau ordinateur : En ligne";
          networkOffline: "Réseau ordinateur : Hors ligne";
        };
        servicesSection: {
          title: "Alertes de service";
          activeBadge_zero: "Aucune active";
          activeBadge_one: "{{count}} active";
          activeBadge_other: "{{count}} actives";
          description: "Pastille dans la barre d’application avec popover récapitulatif et encart contextuel sous l’en-tête. Plusieurs services peuvent être impactés simultanément.";
        };
        scenarios: {
          offline: {
            title: "Hors ligne";
            description: "Pilule rouge bloquante avec halo d’arrivée, action Réessayer.";
          };
          maintenance: {
            title: "Maintenance en cours";
            description: "Pilule ambre bloquante avec halo d’arrivée, action Recharger.";
          };
          updating: {
            title: "Mise à jour disponible";
            description: "Pilule bleue masquable (bascule dans la pastille d’en-tête si masquée).";
          };
          incidentDocuments: {
            title: "Incident — Fichiers";
            description: "Pastille d’en-tête rouge + encart local sous l’en-tête.";
          };
          degradedCashJournal: {
            title: "Ralentissement — Journal de caisse";
            description: "Pastille d’en-tête ambre + encart local sous l’en-tête.";
          };
          degradedApi: {
            title: "Ralentissement — API";
            description: "Pastille d’en-tête ambre + détail dans le popover.";
          };
          combined: {
            title: "Scénario combiné";
            description: "Active mise à jour, incident Fichiers et ralentissement API en même temps.";
          };
        };
        custom: {
          title: "Alerte personnalisée";
          description: "Compose une alerte sur mesure et publie-la en direct dans le shell de l’application.";
          kindLabel: "Type d’alerte";
          serviceLabel: "Service concerné";
          serviceNone: "Aucun (alerte globale)";
          customServiceLabel: "Nom de service personnalisé";
          customServicePlaceholder: "Ex. Signature électronique";
          titleLabel: "Titre personnalisé (optionnel)";
          messageLabel: "Message personnalisé (optionnel)";
          actionLabel: "Action proposée";
          actionNone: "Aucune";
          dismissibleLabel: "Autoriser le masquage";
          dismissibleLocked: "Toujours bloquante pour hors ligne et maintenance.";
          placementLabel: "Affichage dans l’option D";
          placementIsland: "Dynamic Island (centrée sur la barre d’application, largeur au contenu, 1 seul état)";
          placementHeaderAndBanner: "Pastille d’en-tête + popover + encart local sous l’en-tête";
          placementHeaderOnly: "Pastille d’en-tête + popover";
          publish: "Publier l’alerte";
          update: "Mettre à jour";
        };
        activeCard: {
          title: "Alertes actives";
          description: "Suivi en direct du store mémoire et contrôle du masquage.";
          empty: "Tous les services sont actuellement nominaux. Active un scénario ou publie une alerte personnalisée.";
          dismissed: "Masquée";
          queued: "En attente";
          blocking: "Bloquante";
          remove: "Supprimer";
          restore: "Tout réafficher";
          placementTagIsland: "Dynamic Island";
          placementTagHeaderBanner: "Header + encart";
          placementTagHeader: "Header";
        };
        scopedPreview: {
          title: "Aperçu d’encart embarqué dans un écran";
          description: "Exemple de composant <SystemStatusBanner service=\"documents\" /> affiché au sein d’une page métier.";
          empty: "Aucun incident ni ralentissement actif sur le service Fichiers.";
        };
      };
    };
  }
}
