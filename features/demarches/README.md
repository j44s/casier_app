# @casier/demarches — Démarches en ligne

Accès rapide aux portails administratifs utiles à une entreprise (santé, social et paie, fiscal, juridique), dans
l'espace entreprise (`/demarches`). Écran statique : de simples liens externes, ouverts dans un nouvel onglet.

## Parcours

- **Liste** (`page.tsx`) : portails regroupés par thème, chacun avec sa description et ses démarches courantes.
- **Recherche** : filtre les portails sur le thème, le nom, la description et les démarches (textes affichés, donc
  dans la langue de l'interface), sans tenir compte des accents ni de la casse. Sans résultat, un message renvoie vers la Messagerie du cabinet.

## Structure

```
src/
  domain/
    portals.ts   portails par thème (identifiants, URL, démarches) et searchPortals(query, text)
  i18n/          fr.json, en.json : thèmes, noms, descriptions et démarches (`groups`, `portals`, `tasks`)
  page.tsx       liste et recherche (route /demarches)
```

## Données et persistance

Aucune : la liste des portails est une donnée de référence, en dur dans `domain/portals.ts` (identifiants et URL ;
les textes sont dans `src/i18n/`). Rien n'est enregistré
dans le navigateur.

## Droits

Service `demarches` (`packages/core/src/services.ts`) : `read` (consulter les démarches). Sans lui, l'entrée
« Démarches en ligne » n'apparaît pas dans la navigation.

## Utilisé ailleurs

- `app/src/app/(app)/demarches/page.tsx` : route mince vers `@casier/demarches/page`.

## Migration vers une vraie API

Rien d'obligatoire : la liste peut rester dans le code. Si le cabinet doit pouvoir la modifier (portails régionaux,
liens propres à une profession), servir `PORTAL_GROUPS` par un GET (ex. `/api/demarches`) lu avec `useQuery` dans un
hook `application/use-portals.ts`, et garder `searchPortals` (filtrage côté client) dans le domaine.

## Points d'attention

- Les liens sont externes (`target="_blank"`, `rel="noopener noreferrer"`) : vérifier les URL quand un organisme
  change d'adresse (ex. Pôle emploi → France Travail).
- La clé d'une carte est l'identifiant du portail ; un identifiant de démarche est unique sur tout l'écran
  (`tasks.<démarche>` dans `src/i18n/`).
