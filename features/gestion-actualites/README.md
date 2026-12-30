# @casier/gestion-actualites — Gestion des actualités

Écran des collaborateurs du cabinet (`/gestion-actualites`) pour rédiger, publier, modifier et supprimer les
actualités affichées aux clients (accueil et page « Actualités »). **Maquette** : la liste est celle de
`@casier/actualites`, enregistrée dans le navigateur.

## Parcours

- **Tableau** (`page.tsx`, lignes `ui/news-row.tsx`) : recherche (titre, détail), filtre par date de publication,
  pagination (10, 20 ou 50 par page). Chaque ligne montre la vignette, l'état (Publiée, Programmée, Non publiée), les
  activités ciblées et les conditions d'affichage ; boutons publier / modifier / supprimer (avec confirmation).
- **Formulaire** (`ui/news-form.tsx`, panneau latéral) : date et activation de la publication, contenu avec aperçu
  en direct (`NewsCard`), URL de l'image et de l'article, activités associées, conditions d'affichage (forme
  juridique, catégorie de revenu, LDM de paie).
- **Choix des activités** (`ui/activity-picker.tsx`) : deux pages glissantes dans le même panneau, sections NAF puis
  divisions d'une section, avec recherche par code ou par nom.
- **Rétablir les actualités de démonstration** : supprime les modifications.

## Structure

```
src/
  domain/
    naf.ts               nomenclature NAF rév. 2 (sections, divisions), activityOf, sélection (toggleActivity,
                         sectionState…), recherche (filterSections)
  i18n/                  textes de l'écran, fr.json et en.json (ADR 0009 ; messages.ts généré par npm run i18n)
  ui/
    news-row.tsx         ligne du tableau
    news-form.tsx        formulaire d'une actualité
    activity-picker.tsx  SlidePanels, panneaux des sections et des divisions, ActivityChip, useActivityLabels
  page.tsx               tableau, panneau d'édition, confirmation de suppression (route /gestion-actualites)
```

Pas de couche `application/` ni `infrastructure/` : les données et leur persistance sont celles de
`@casier/actualites` (`application/use-news`, `domain/news`, `ui/news-card`).

## Données et persistance

| Donnée     | Clé localStorage | Portée                                     |
| ---------- | ---------------- | ------------------------------------------ |
| Actualités | `casier.news`    | navigateur (store de `@casier/actualites`) |

Activités ciblées : `S:<lettre>` pour une section entière, `D:<2 chiffres>` pour une division. Cocher toutes les
divisions d'une section la remplace par la section.

## Droits

Service `gestion-actualites` (`packages/core/src/services.ts`, réservé aux collaborateurs) : `read`, `create`
(rédiger), `update` (modifier, publier), `delete`.

## Utilisé ailleurs

Nulle part : seule la route `app/src/app/(app)/gestion-actualites/page.tsx` importe `page`.

## Migration vers une vraie API

Tout se fait dans `@casier/actualites` (voir son README) : `useNews()` garde sa signature (`news`, `save`, `remove`),
`reset` disparaît avec son bouton. Ici, seulement :

1. Gérer l'attente et les erreurs d'enregistrement (toasts après la réponse du serveur, pas avant).
2. L'identifiant d'une nouvelle actualité (`actu-<horodatage>`) est fourni par le serveur.
3. La nomenclature NAF (`domain/naf.ts`) peut rester locale (données de référence stables).

## Points d'attention

- Textes traduits (fr, en) dans `src/i18n/`. Restent en français dans toutes les langues : les libellés NAF
  (nomenclature officielle de l'INSEE) et les formes juridiques et catégories de revenu (`LEGAL_FORMS`,
  `INCOME_CATEGORIES` de `@casier/actualites`), qui sont des valeurs enregistrées dans les actualités.
- La teinte d'une nouvelle actualité est tirée au hasard à l'ouverture du formulaire : l'aperçu ne change pas pendant
  la saisie.
- Une date future avec publication active donne une actualité « Programmée », invisible des clients jusqu'à cette date.
- Le ciblage (activités, conditions) est enregistré mais n'est pas encore appliqué côté clients.
