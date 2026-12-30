# @casier/notifications — Notifications

Notifications du compte connecté (`/notifications`) : la liste complète et les préférences, plus l'aperçu de la cloche
dans l'en-tête. **Maquette** : les notifications sont générées dans le navigateur, sans lien avec les vraies données ;
seuls l'état lu / non lu, les suppressions et les préférences sont enregistrés.

## Parcours

- **Mes notifications** (`page.tsx` → `ui/notification-list.tsx`) :
  - barre de filtres collée en haut (`ui/notification-toolbar.tsx`) : recherche (sans accents), statut, entreprise,
    type d'événement, domaine, période ; chaque option affiche son nombre de résultats avec les autres filtres ;
    filtres actifs en pastilles ;
  - tableau groupé par date (`ui/notification-table.tsx`), 25 lignes puis « Charger plus » ; sélection multiple et
    actions groupées (lu, non lu, supprimer), « Tout marquer comme lu » ;
  - détail en panneau latéral (`ui/notification-sheet.tsx`) : précédente / suivante, lu / non lu, supprimer, « Voir
    dans Fichiers » pour les types liés à un document. Ouvrir une notification la marque comme lue.
- **Préférences** (`ui/notification-preferences-form.tsx`) : types × canaux (navigateur, e-mail, mobile ; sécurité
  obligatoire), fréquence et heure des e-mails, plage « Ne pas déranger », entreprises suivies. Brouillon, puis
  « Enregistrer » / « Annuler ». L'onglet est dans l'adresse (`#preferences`).
- **Cloche** (`app`) : nombre de non lues, dernières notifications (`ui/notification-item.tsx`), « Tout marquer
  comme lu ».

## Structure

```
src/
  domain/
    notification.ts              EventType, eventAllowed (droits), AppNotification, DOMAINS, PERSONAL,
                                 état enregistré : applyOverrides, withOverride
    filters.ts                   Filters, matches (recherche, statut, facettes, période)
    preferences.ts               CHANNELS, EVENT_GROUPS, isLocked, EMAIL_FREQUENCIES, DEFAULT_PREFERENCES,
                                 parsePreferences
  infrastructure/
    notifications-repository.ts  stores (état lu / supprimé, préférences), receivedNotifications()
    demo-data.ts                 generateNotifications() : 64 notifications fictives, datées par rapport à maintenant
  application/
    use-notifications.ts         useNotifications() : notifications visibles, unreadCount, ready, setUnread, remove
    use-notification-preferences.ts  useNotificationPreferences() : preferences, save
  ui/                            notification-list, notification-toolbar, notification-table, notification-sheet,
                                 notification-preferences-form, notification-item, event-icon,
                                 use-labels (libellés traduits d'un type, d'un domaine, d'une entreprise)
  i18n/                          fr.json, en.json : textes de l'écran (espace « notifications », ADR 0009)
  page.tsx                       onglets « Mes notifications » / « Préférences » (route /notifications)
```

## Données et persistance

| Donnée                         | Clé localStorage                  | Portée                    |
| ------------------------------ | --------------------------------- | ------------------------- |
| État lu / non lu, suppressions | `casier.notifications`            | navigateur (tous comptes) |
| Préférences                    | `casier.notification-preferences` | navigateur (tous comptes) |

`casier.notifications` ne contient que les changements, par identifiant (`{ "notif-3": { "unread": false },
"notif-9": { "deleted": true } }`) ; les notifications elles-mêmes sont générées à chaque chargement de page, dans le
navigateur seulement (liste vide et squelette au rendu serveur : `ready` est faux). Les préférences enregistrées sont
complétées par les valeurs par défaut (`parsePreferences`).

## Droits

Pas de service propre : chaque type de notification dépend du service de son événement (`eventAllowed` dans
`domain/notification.ts`, services de `packages/core/src/services.ts`) : `documents` (dépôt, partage, signature, paie,
stockage), `depot` (import), `messagerie`, `messagerie-cabinet` (message d'une entreprise), `actualites`, `banque` (paiement, banque à reconnecter,
transactions à justifier : réservé aux adhérents, groupe « Banque et paiements » des préférences, lien vers
`/banque`) ; échéances
et sécurité sont toujours reçues. Sans le service, ses notifications ne sont ni affichées, ni filtrables, ni
proposées dans les préférences.

## Utilisé ailleurs

- `app/src/components/shell/app-actions.tsx` : `useNotifications()` (pastille et aperçu de la cloche, « Tout
  marquer comme lu ») et `NotificationItem`.

## Migration vers une vraie API

Tout se passe dans `infrastructure/notifications-repository.ts` et `application/` (ADR 0003, skill `/migration-api`) :

1. **Liste** : `receivedNotifications()` devient `GET /notifications` (paginé, plus récentes d'abord). Dans
   `use-notifications.ts`, passer à `useQuery` en gardant le même retour (`notifications`, `unreadCount`, `ready` =
   requête chargée, `setUnread`, `remove`).
2. **Lu / non lu, suppression** : `overridesStore` disparaît ; `setUnread` devient `PATCH /notifications` (ids,
   `unread`) et `remove` `DELETE /notifications` (ids), avec mise à jour optimiste. `applyOverrides` n'est plus utile.
3. **Filtrage par préférences et droits** : à faire côté serveur (le serveur n'envoie pas ce que l'utilisateur ne
   doit pas recevoir) ; `eventAllowed` et `parsePreferences` sont réutilisables tels quels.
4. **Préférences** : `preferencesStore` devient un GET / PUT des préférences de l'utilisateur (aujourd'hui partagées
   par tous les comptes du navigateur) ; elles pilotent aussi l'envoi des e-mails et des notifications mobiles.
5. **Temps réel** : nouvelles notifications par SSE ou WebSocket (invalidation de la requête), pour la cloche.
6. Supprimer `infrastructure/demo-data.ts`.

## Points d'attention

- Textes dans `src/i18n/` (ADR 0009) : le domaine ne renvoie que des identifiants (types, domaines, canaux, groupes,
  fréquences) ; l'interface les traduit (`ui/use-labels.ts`). La recherche porte sur les libellés traduits
  (`matches` reçoit `searchText`). Le texte des notifications de démonstration reste en français (données).

- Une notification désactivée « Dans le navigateur » disparaît de la liste **et** de la cloche ; la sécurité est
  obligatoire dans le navigateur et par e-mail (`isLocked`).
- Les notifications du compte personnel (`companyId: null`) sont toujours affichées, quelles que soient les
  entreprises suivies ; dans les filtres, elles ont la valeur `PERSONAL`.
- Le formulaire de préférences est remonté (`key`) à chaque changement des préférences enregistrées : le brouillon
  repart de la valeur enregistrée.
- Les identifiants `notif-<n>` sont stables d'un chargement à l'autre : l'état enregistré reste valable même si les
  dates sont recalculées.
