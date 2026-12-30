# @casier/system-status — État du système et alertes transverses

Module transverse chargé de centraliser et diffuser les états système selon l'**option D (hybride)**, avec un écran de
test réservé au développement (`/etat-systeme`, `NEXT_PUBLIC_SESSION_TEST_TOOLS=true`) :

- **Dynamic Island** (`SystemStatusIsland`) : perte de réseau (`offline`), maintenance (`maintenance`) et mise à jour
  (`updating`). Montée dans `<header>` de `app-shell.tsx` (centrée horizontalement et verticalement dans la barre
  d'application), largeur ajustée au contenu, **un seul état affiché à la fois** (le plus prioritaire), transformation
  animée sur le modèle de `CookieConsentLauncher` (`Échap` pour refermer, respect de `prefers-reduced-motion`).
- **Pastille dans la barre d'application + popover** (`SystemStatusHeaderBadge`) : incidents (`incident`),
  ralentissements (`degraded`) ou rappel d'une alerte globale masquée.
- **Encart local** (`SystemStatusBanner`) : bandeau discret sous l'en-tête pour un service impacté (également
  réutilisable dans un écran précis via la prop `service`).
- **Écran de test** (`src/page.tsx` → `/etat-systeme`) : deux blocs séparés (**Dynamic Island** exclusif à 1 état max,
  et **Alertes de service** cumulables avec aperçu `<SystemStatusBanner service="documents" />`), bouton de scénario
  combiné, formulaire d'alerte personnalisée et suivi en direct du store. Masqué hors développement (retourne 404 sans
  `NEXT_PUBLIC_SESSION_TEST_TOOLS=true`).

Lorsque tout est nominal, aucun élément n'est rendu.

## Structure

```
src/
  domain/
    status.ts             types, priorités, tri, filtrage, isIslandNotice, isBlockingNotice, canDismissNotice
  infrastructure/
    status-repository.ts  stores en mémoire (noticesStore, dismissedStore) et opérations CRUD
  application/
    use-system-status.ts  hook useSystemStatus() (écoute online/offline sûre pour l'hydratation)
    use-notice-copy.ts    résolution des libellés traduits d'une alerte (useNoticeCopy)
  ui/
    status-style.ts               icônes et couleurs par type d'alerte, libellés de services
    system-status-island.tsx      pilule flottante dépliable (offline, maintenance, updating)
    system-status-header-badge.tsx pastille header + popover listant toutes les alertes actives
    system-status-banner.tsx      encart contextuel pour les services impactés
    test/
      scenarios.ts                scénarios de démonstration
      custom-notice-form.tsx      formulaire d'alerte personnalisée
      active-notices-card.tsx     liste des alertes actives (masquer / réafficher / supprimer)
      system-status-test-page.tsx écran complet /etat-systeme
  i18n/
    fr.json, en.json      textes (espace « system-status », ADR 0009)
    messages.ts           généré par `npm run i18n`
  page.tsx                route /etat-systeme (garde NEXT_PUBLIC_SESSION_TEST_TOOLS)
```

## Utilisé ailleurs

- `app/src/components/shell/app-shell.tsx` : `SystemStatusHeaderBadge`, `SystemStatusBanner` et `SystemStatusIsland`.
- `app/src/app/(app)/etat-systeme/page.tsx` : `page` (route mince de l'espace utilisateur).

## Données et persistance

Trois stores en mémoire (`createMemoryStore` de `@casier/core/store`, ADR 0003) :

- `noticesStore` : alertes système actives (incidents, dégradations, maintenances, mises à jour).
- `dismissedStore` : identifiants des alertes refermées par l'utilisateur pour la session en cours.
- `offlineStore` : état hors ligne réel du navigateur (`navigator.onLine` + `navigator.connection.type === "none"`),
  alimenté par un seul jeu d'écouteurs global à compteur de références (`online`, `offline`, `focus`,
  `visibilitychange`, `connection.change`). Toujours `false` au SSR pour éviter tout écart d'hydratation.

## Droits

Aucun service : les alertes système concernent tous les comptes, quel que soit le rôle.

## Migration vers une vraie API

Seul `infrastructure/status-repository.ts` change : remplacer ou alimenter `noticesStore` depuis un endpoint
`GET /api/status` (polling périodique ou flux SSE), ou via les intercepteurs réseau qui appellent
`reportSystemNotice` / `clearSystemNotice`. Les types de `domain/`, le hook `useSystemStatus()` et les futurs
composants `ui/` restent inchangés.

## Points d'attention

- Les alertes bloquantes (`offline`, `maintenance`) ne peuvent pas être masquées tant qu'elles sont actives.
- `domain/` ne contient aucun texte traduit : les libellés par défaut viennent de `src/i18n/` à partir de `kind`.
  `title` et `message` ne servent que pour un texte dynamique renvoyé par le serveur.
- Pas de React Context/Provider pour partager l'état : les consommateurs s'abonnent au `Store` via `useSystemStatus()`
  (ADR 0003).
