---
name: typescript-casier
description: Conventions TypeScript du projet Casier — types du domaine, unions plutôt qu'enums, constantes as const, imports type, nommage, gestion d'erreurs, formatage. À consulter avant d'écrire ou de revoir du TypeScript dans le monorepo.
---

# TypeScript dans Casier

Configuration : `packages/tsconfig` (`strict`, `moduleResolution: bundler`, `isolatedModules`). Pas d'étape de build :
Next.js compile les sources des paquets.

## Types

- Les types du métier vivent dans `domain/` et sont la seule source : l'infrastructure et l'interface les importent.
- `type` plutôt qu'`interface` (sauf contrat à implémenter, comme `Store<T>`).
- Favoriser des types nommés pour les props de composants React (`type <Composant>Props = { … }`) plutôt que des
  types objets en ligne (surtout au-delà d'une prop ou avec commentaires JSDoc).
- Unions de littéraux, jamais d'`enum` :
  ```ts
  export const FOLDERS = [{ id: "inbox", label: "Boîte de réception" }, …] as const;
  export type FolderId = (typeof FOLDERS)[number]["id"];
  ```
- Libellés d'affichage à côté du type : `Record<Access, string>` ou tableau `{ value, label }[]`.
- `satisfies` pour vérifier un objet sans perdre ses clés littérales.
- Dates en chaîne ISO dans les données (sérialisables en JSON) ; `Date` seulement le temps d'un calcul.
- Pas de `any`. `unknown` pour ce qui vient de l'extérieur (JSON, `parse` d'un store), puis on le convertit.
- `!` seulement quand l'invariant est évident à la lecture (ex. `COMPANIES[0]!`).
- Paramètres optionnels plutôt que surcharges ; objets d'options au-delà de trois paramètres.

## Imports

- `import type { … }` ou `import { type X, y }` pour les types (requis par `isolatedModules`).
- Dans un paquet : chemins relatifs. Vers un autre paquet : son nom (`@casier/ui/components/button`).
  Dans `app` : `@/…` désigne `app/src`.
- Ordre : bibliothèques, puis `@casier/*`, puis relatifs, séparés par une ligne vide.
- Pas de fichier « barrel » (`index.ts` qui réexporte tout) : les `exports` du `package.json` suffisent.

## Nommage

- Fichiers en kebab-case (`email-repository.ts`), composants en PascalCase, hooks `useXxx`, constantes globales en
  SCREAMING_SNAKE_CASE, fonctions pures nommées par ce qu'elles renvoient (`unreadInInbox`, `formatSiret`).
- Identifiants et code en anglais, textes visibles et commentaires en français.

## Fonctions et erreurs

- Fonctions pures du domaine : entrées → sortie, pas d'effet, pas de `new Date()` caché (passer `now` en paramètre).
- Validation : fonctions `isXxx(value): boolean` dans `domain/` (voir `parametres-entreprise`), messages d'erreur
  dans l'interface.
- `try {} catch {}` vide seulement autour d'API navigateur qui peuvent échouer sans conséquence (stockage plein).
- Commentaires : `/** … */` sur ce qui est exporté et non évident ; expliquer le pourquoi, pas le quoi.

## Formatage et vérification

`npm run fmt -- <fichiers>` puis `npm run typecheck` (skill `/verifier`).
