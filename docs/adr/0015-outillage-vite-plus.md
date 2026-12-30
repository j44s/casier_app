# 0015. Vite+ pour tout l'outillage du monorepo, Next.js pour l'application

- Statut : Acceptée
- Date : 2026-12-14 (regroupe les anciennes ADR 0015 et 0016 le 2026-12-15 ; complétée les 2026-12-21 et 2026-12-30)

## Contexte

Casier utilise Next.js pour l'application et npm pour les workspaces. Il faut, avec des versions fixées par le projet,
un formateur, un linter et un lanceur de tâches de monorepo (`dev`, `build`, `start`, `typecheck` : ordre des
dépendances entre workspaces, cache, filtres), sans toucher à la stack applicative. Turborepo lançait les tâches ;
Vite+ apporte à la fois le lint, le formatage et un lanceur de tâches (`vp run`).

## Décision

- La racine installe `vite-plus` (dépendance de développement) et configure Oxfmt et Oxlint dans `vite.config.ts` :
  `npm run fmt`, `npm run fmt:check`, `npm run lint`. Les fichiers générés (`messages.ts`, `registry.ts`,
  `*.generated.ts`) en sont exclus.
- `vp run` remplace Turborepo (`turbo`, `turbo.json` et `.turbo/` sont retirés). Scripts de la racine :
  - `dev`, `build` : `vp run @casier/web#dev`, `vp run @casier/web#build` (seule l'application a ces scripts) ;
  - `start` : `vp run @casier/web#build && vp run @casier/web#start` ;
  - `typecheck` : `deps:check`, `i18n:check`, `widgets:check`, puis `vp run -r --cache typecheck` (tous les paquets,
    dans l'ordre de leurs dépendances, avec cache).
- Next.js reste le serveur et le constructeur de l'application ; npm reste le gestionnaire de paquets. Vite+ ne sert
  ni de serveur, ni de constructeur, ni de lanceur de tests.

## Conséquences

- Un seul outil de développement en plus de Next.js et npm, une seule configuration (`vite.config.ts`), une version
  commune pour tous, installée par `npm install`.
- Le cache de `vp run` est dans `node_modules/.vite` (déjà ignoré) ; il suit automatiquement les fichiers lus par
  chaque tâche. `dev`, `build` et `start` ne sont pas mis en cache.
- Vite+ est jeune : une mise à jour de `vite-plus` peut changer le comportement des tâches ; vérifier
  `npm run typecheck` et `npm run build` après chaque mise à jour.
- Le linter signale des avertissements existants ; ils ne sont pas corrigés dans le cadre de cette décision.

## Alternatives écartées

- Garder Turborepo à côté de Vite+ : deux outils, deux configurations et deux caches pour le même travail.
- `vp dev` / `vp build` (serveur Vite) : remplacerait Next.js, hors du périmètre.
- Un formateur et un linter séparés sans configuration versionnée : pas de version identique pour tous.

## Complément (2026-12-21) — Vérifications à chaque modification de module

En plus de `npm run fmt -- <chemins>` et `npm run typecheck`, chaque création ou modification d'un module ou écran
passe par :

- `npm run i18n` (ou `npm run i18n:check`, déjà inclus dans `npm run typecheck`) après tout changement touchant les
  textes : parité `fr / en`, suppression des clés inutilisées et régénération des `messages.ts` (ADR 0009) ;
- `npm run lint` (objectif : **0 erreur et 0 avertissement** — corriger tout nouvel avertissement introduit) ;
- `npm run arch:check` (respect des couches et du sens des imports) ;
- `npm run deadcode` (détection des fichiers jamais importés, exports morts et exports purement internes).
