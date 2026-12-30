# 0003. Persistance derrière l'interface `Store`

- Statut : Acceptée
- Date : 2026-12-11 (complétée les 2026-12-14 et 2026-12-21)

## Contexte

La maquette n'a pas de backend, sauf pour les fichiers (`/api`, stockage sur disque). Chaque écran enregistrait ses
données dans le localStorage avec sa propre copie d'une quarantaine de lignes (cache, abonnés, événement `storage`,
erreurs de JSON), soit 19 copies légèrement différentes.

## Décision

- `@casier/core/store` définit le **port** `Store<T>` : `get`, `set`, `reset`, `subscribe`, et `initial` (valeur rendue
  côté serveur). Il fournit deux adaptateurs : `createLocalStore` (localStorage, maquette) et `createMemoryStore`
  (tests), plus `storeFamily` pour un store par compte ou par entreprise.
- `@casier/ui/hooks/use-store` relie un `Store` à React (`useSyncExternalStore`, sans écart d'hydratation).
- Dans un écran, les stores sont créés dans `infrastructure/` (souvent `<écran>-repository.ts`) ; les hooks de
  `application/` les lisent avec `useStore` et les modifient avec des fonctions pures du `domain/`.
- Les clés localStorage commencent par `casier.` ; les données de démo par compte sont créées au premier accès
  (`seed`) puis enregistrées.
- Complément (2026-12-14) : troisième adaptateur `createCookieStore`, pour une valeur que **le serveur doit lire**
  ou qui doit **expirer d'elle-même** (`maxAgeDays`) : premier usage, le consentement aux cookies
  (`casier-cookie-consent`, 13 mois). Nom en `casier-…` comme `casier-session`. Tout le reste reste dans le
  localStorage : un cookie part avec chaque requête et ne dépasse pas ~4 Ko.
- Les fichiers (écran `documents`) passent déjà par une API HTTP et TanStack Query : c'est le modèle cible.

## Migration vers une vraie API

Pour un écran donné, dans `infrastructure/` seulement :

1. Remplacer le store localStorage par un client HTTP (`fetch`) qui renvoie les mêmes types du `domain/`.
2. Dans `application/`, remplacer `useStore(store)` par `useQuery` / `useMutation` (TanStack Query, comme
   `features/documents/src/application/`), en gardant la même signature de hook.
3. Supprimer `infrastructure/demo-data.ts` (les données viennent du serveur).
4. Les composants de `ui/` et le `domain/` ne changent pas. Les fonctions pures du domaine peuvent être reprises
   telles quelles côté serveur.

Le skill `/migration-api` détaille ces étapes.

## Conséquences

- Une seule implémentation à corriger ou à faire évoluer (synchronisation entre onglets, gestion des erreurs).
- Les écrans ne lisent plus jamais `localStorage` directement.
- `Store` est synchrone : une API asynchrone passe par TanStack Query dans `application/`, pas par `Store`.
- Complément (2026-12-21) : un écran ou un composant volumineux ne justifie pas l'ajout d'un `Provider` React pour
  partager des données métier — les stores existants (`useStore`) sont déjà observables partout. Préférer le découpage
  en sous-composants (`ui/<zone>/`, ADR 0001) et des fonctions pures dans `domain/`, ou un paramètre d'URL /
  `createMemoryStore` pour un état d'UI léger (mois affiché, onglet actif…). Un `Provider` reste réservé à un état
  d'UI éphémère complexe partagé sur plusieurs niveaux profonds.

## Alternatives écartées

- Zustand / Redux : une dépendance de plus pour ce que `useSyncExternalStore` fait déjà.
- Repository asynchrone par entité dès maintenant : prématuré tant que l'API n'existe pas.
