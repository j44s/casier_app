# 0001. Structure du code : monorepo, un paquet par écran ou module, clean architecture, routes minces

- Statut : Acceptée
- Date : 2026-12-11 (regroupe les anciennes ADR 0001, 0002, 0006 et 0013 le 2026-12-15 ; complétée les 2026-12-21 et 2026-12-30)

## Contexte

Casier est une maquette qui grossit écran par écran et qui doit pouvoir être reprise par une vraie application. Dans
un seul dossier `app/`, les écrans finissent par s'importer mutuellement ; dans un même fichier `lib/*.ts`, types,
règles métier, lecture du localStorage et hooks React se mélangent, si bien que brancher une vraie API oblige à tout
réécrire. Certains sujets (devis, factures, clients, articles…) servent à plusieurs écrans sans avoir de page à eux.
Enfin, Next.js 16 impose ses conventions de fichiers dans `app/` : y mettre les écrans les lierait au routeur.

## Décision

**Monorepo npm** (tâches : ADR 0015) :

- `app` : l'application Next.js, réduite aux routes, à la mise en page et à la coque (barre latérale, menus).
- `features/<nom>` (`@casier/<nom>`) : un **écran** (avec sa page) ou un **module** (sans page ni route).
- `packages/ui` (design system), `packages/account` (compte connecté), `packages/core` (logique partagée sans React),
  `packages/preview` (base du viewer, ADR 0008).
- Sens des dépendances : `core` ← `ui` ← `account` ← `features` ← `app`, jamais de cycle ; une brique de `packages/`
  n'importe jamais un écran. Ce qui sert à plusieurs écrans descend dans `ui` (affichage) ou `core` (logique).
- Les paquets restent en TypeScript source, compilés directement par Next.js. Versions partagées dans le `catalog`
  du `package.json` racine, injectées par `scripts/sync-deps.mjs`.

**Clean architecture dans chaque paquet** ; les dépendances ne vont que vers l'intérieur :

```
features/<nom>/src/
  domain/          Types, constantes et règles pures. Ni React, ni Next, ni navigateur, ni autre couche.
  infrastructure/  Persistance (stores, client HTTP), données de démonstration. Pas de React.
  application/     Hooks React = cas d'usage. Relient le domaine et l'infrastructure.
  ui/              Composants React. Passent par application/ (jamais par infrastructure/).
  server/          (si besoin) Code serveur `server-only` : handlers des routes /api, accès disque.
  i18n/            Textes (ADR 0009), importables par toutes les couches.
  page.tsx         Point d'entrée d'un écran (export par défaut), plus `settings-page.tsx` le cas échéant.
```

- On ne crée une couche que si le paquet en a besoin. `ui/` peut importer `domain/`. Données de référence métier
  (codes NAF…) dans `domain/` ; données fictives dans `infrastructure/demo-data.ts`.
- Depuis un autre paquet, on importe `page`, `application/*`, `domain/*` ou `ui/*`, jamais `infrastructure/*`.
- `scripts/check-architecture.mjs` vérifie ces règles (`npm run arch:check`, lancé par `npm run typecheck`).

**Modules assemblés par un écran** : un module exporte ses composants (onglet, widget…) ; l'écran qui l'affiche
(ex. Ventes pour devis, factures, articles, clients) lit `can("<service>", action)` et lui passe ses droits en
`rights` (type `Rights`). Un module n'appelle jamais `can` et ne connaît pas les adresses ; il peut lire un autre
module par son `application/` ou son `domain/`.

**Routes minces** : `app/src/app/(app)/<route>/page.tsx` importe l'écran de son paquet et le rend, sans autre
logique ; `app/src/app/api/**/route.ts` réexporte `@casier/<écran>/server/routes/*` (seule la config de segment
reste dans le fichier). Avant d'utiliser une API de Next.js, lire `node_modules/next/dist/docs/` (voir AGENTS.md).

## Conséquences

- Un écran ou un module se lit, se teste, se migre vers l'API (seule `infrastructure/` change, ADR 0003) et se
  supprime d'un bloc ; un autre écran peut afficher un module avec d'autres droits.
- Les règles métier sont des fonctions pures, testables sans navigateur. Changer d'URL ne touche qu'un fichier.
- Plus de cérémonie (package.json, tsconfig, `npm install`) et de fichiers, avec une couche `application/` parfois
  très mince : le skill `/nouvel-ecran` l'automatise.
- Les composants d'un module gardent `import type {} from "../i18n/messages"` pour que ses textes soient typés quand
  l'écran les compile.

## Alternatives écartées

- Un seul paquet avec des dossiers par écran, ou par type technique (`components/`, `lib/`, `hooks/`) : rien
  n'empêche les imports croisés ni ne dit ce qui dépend de quoi.
- Ports et adaptateurs complets (interfaces par entité, injection) : trop lourd ; `Store<T>` suffit (ADR 0003).
- Une route et un service de droits par sujet (`/ventes/devis`…) : quatre écrans pour un seul parcours à onglets, et
  une page des droits encombrée.
- pnpm (catalog natif) : npm était déjà en place ; `sync-deps.mjs` comble le manque.

## Complément (2026-12-21) — Revue systématique à chaque création ou modification

À chaque création ou modification d'un écran ou d'un module, vérifier systématiquement avant de terminer :

- **Imports et dépendances** : aucun import inutilisé, sens des couches respecté (`npm run arch:check`), logique ou
  composant déjà présent dans `@casier/core` / `@casier/ui` réutilisé (plutôt que dupliqué).
- **Code mort** : lancer `npm run deadcode`, supprimer les fichiers et exports devenus inutiles (notamment après
  retrait d'un onglet ou déplacement de fonctionnalité) et retirer `export` sur les symboles purement internes.
- **Traductions (ADR 0009)** : mettre à jour `fr.json` et `en.json` à chaque ajout, modification ou suppression de
  texte affiché, supprimer les clés de traduction qui ne sont plus utilisées (après vérification hors de `i18n/`), puis
  relancer `npm run i18n` pour régénérer les `messages.ts`.
- **Refactorisation et découpage** : factoriser les blocs ou handlers dupliqués ; contrôler la taille des composants
  d'interface (au-delà d'environ **350–400 lignes**, ou dès qu'un fichier mélange plusieurs états/sections/modales) et
  découper dans un sous-dossier `ui/<zone>/` (comme `ui/settings/` ou `ui/calendar/`) avec les calculs purs déplacés
  dans `domain/` (`buildMonthCells`…). Privilégier le découpage et les `Store` existants plutôt que d'ajouter un
  Provider React pour partager des données métier.
- **Types de props** : favoriser un type nommé `type <Composant>Props = { … }` pour les props des composants React
  plutôt que des objets typés en ligne (conventions `react-casier` et `typescript-casier`).
- **Optimisations** : éviter d'instancier `Intl.DateTimeFormat` / `Intl.NumberFormat` dans les composants ou boucles
  (utiliser les helpers mis en cache de `@casier/core/dates` et `@casier/core/amount`), et précalculer en un seul
  passage (`useMemo`) les calculs répétés sur des grilles ou tableaux.
