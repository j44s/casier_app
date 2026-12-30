# 0004. Droits par service et par action

- Statut : Acceptée
- Date : 2026-12-11 (décision antérieure, consignée a posteriori ; complétée le 2026-12-30)

## Contexte

Les collaborateurs du cabinet et les clients n'ont pas accès aux mêmes écrans, et certains peuvent consulter sans
modifier. Les droits doivent être réglables depuis l'administration.

## Décision

- Chaque écran correspond à un **service** déclaré dans `packages/core/src/services.ts` (`SERVICE_IDS`, `SERVICES`),
  avec ses actions (`read`, `create`, `update`, `delete`) et leurs libellés.
- Dans l'interface : `useServices().can(service, action?)` (`@casier/account/lib/access-store`). Sans action, `can`
  teste l'accès à l'écran. Pour lire plusieurs droits d'un coup, passer un tableau de services ou couples
  `[service, action?]` : `const [canCreate, canUpdate, canDelete] = can([["documents", "create"], ["documents", "update"], ["documents", "delete"]])`
  (retourne un tuple typé exact de booléens dans le même ordre, sans `as const`).
- La barre latérale masque les écrans dont le service n'est pas accordé ; chaque écran masque ou désactive les actions
  non accordées.
- Une permission s'écrit `service.action` (`service.*` : toutes les actions, `*` : tout), sur le modèle de Laravel.
  Le rôle donne les permissions par défaut ; l'administration peut en accorder ou en retirer à chaque personne.
  Les services `staffOnly` restent réservés au cabinet.

## Conséquences

- Ajouter un écran = ajouter son service (le skill `/nouvel-ecran` le fait).
- Ces contrôles sont de l'affichage : la vraie API devra vérifier les mêmes permissions côté serveur
  (`hasPermission` de `@casier/core/services` est réutilisable tel quel).
