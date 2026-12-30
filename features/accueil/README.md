# @casier/accueil — Accueil

Tableau de bord de l'espace entreprise (route `/`) et son réglage dans l'espace utilisateur (`/reglages-accueil`).
L'accueil **assemble** des blocs (widgets) qui vivent chacun dans le paquet de leur écran ; il garde les raccourcis
vers les non-lus et la disposition de la personne.

## Parcours

- **Raccourcis** (hors de la grille) : e-mails non lus (`/emails?filtre=non-lus`) et messages non lus
  (`/messagerie?filtre=non-lues`), chacun selon son service (`email`, `messagerie`) ; lien « Personnaliser » vers
  le réglage.
- **Première visite** (rien d'enregistré) : seulement les widgets qui ont un rang `firstVisit` — « Vos factures
  fournisseurs » puis Sécurité, en pleine largeur. Les autres attendent dans le catalogue du réglage.
- **Accueil vide** (tout retiré) : message et bouton « Ajouter des widgets » vers le réglage.
- **Grille** selon la largeur de l'écran — 12 colonnes (≥ 1280 px), 9 (≥ 1024), 6 (≥ 640) ou 4 — et lignes fines de
  8 px, avec **une disposition par taille d'écran** (`ui/use-screen-columns.ts`) : chaque bloc à sa place et à sa taille
  (`x`, `y`, `w`, `h` en cases), tassé vers le haut (un bloc masqué ou hors des droits ne laisse pas de trou). Le
  contenu d'un bloc s'adapte à la taille de sa case (`useWidgetSize` et `widgetVariant`, ou requêtes de conteneur) et
  défile s'il dépasse. Une taille d'écran jamais
  réglée suit la disposition enregistrée la plus proche, adaptée (largeurs proportionnelles, au moins la largeur
  minimale).
- **Réglage « Accueil »** (espace utilisateur, `settings-page.tsx`, `ui/layout-editor.tsx`), façon écran d'accueil
  Android, sur un plan de travail sombre pointillé comme la découpe d'un document (sans titre) : les vrais blocs,
  qu'on **déplace** en les saisissant n'importe où (sauf le bouton « Retirer »)
  et qu'on **redimensionne** librement : bord gauche ou droit pour la largeur, bord haut ou bas pour la hauteur, coin
  pour les deux (le curseur indique le sens ; un repère marque les coins au survol), sans descendre sous leur **taille
  minimale** (`min` de la fiche, taille d'arrivée d'un widget ajouté : 120 px de haut pour tous, réglable ensuite par pas de 8 px, une
  largeur propre à chaque bloc ; un bloc plus petit que son contenu le fait défiler). Clavier, depuis la barre d'un bloc : flèches pour déplacer, Maj + flèches pour
  redimensionner, Suppr pour retirer (annonces pour les lecteurs d'écran). Le catalogue **« Ajouter un widget »** (`ui/widget-catalog.tsx`)
  s'ouvre par le bouton du même nom dans la barre du bas, en panneau latéral (à droite en grand écran, par-dessus sur
  petit écran ; ouvert d'emblée par `?ajouter`). Il liste les widgets retirés ou jamais affichés, sans ceux hors des
  droits, triés par nom ; chacun s'ajoute par « + » (en bas de la grille) ou en le **glissant sur la grille** à la
  place voulue (`placeWidget`). Un widget placé mais hors des droits garde son cadenas. « Rétablir la disposition par défaut » (celle
  de la première visite) est dans la barre du bas, à côté d'« Enregistrer ». Les changements forment un **brouillon** : la barre flottante en bas du plan de travail (qui occupe la hauteur de l'écran, son contenu défilant à l'intérieur) les valide
  (« Enregistrer ») ou les abandonne (« Annuler les modifications ») ; quitter la page avec des changements non
  enregistrés demande confirmation. Grille
  interactive : `react-grid-layout` (ADR 0018). En haut du plan de travail, la
  **taille d'écran réglée** (Grand écran, Portable, Tablette, Mobile ; celle de l'écran utilisé d'abord, marquée d'un
  point), affichée à une largeur proche ; un brouillon par taille, tous enregistrés ensemble.

## Blocs

| Id                       | Widget                       | Paquet (`src/ui/widgets/`) | Service          |
| ------------------------ | ---------------------------- | -------------------------- | ---------------- |
| `toSort`                 | Documents à classer          | `@casier/documents`        | `documents`      |
| `invoicesToApprove`      | Factures à approuver         | `@casier/factures`         | `factures`       |
| `deliverablesToValidate` | Livrables à valider          | `@casier/livrables`        | `livrables`      |
| `banner`                 | Vos factures fournisseurs    | `@casier/informations`     | —                |
| `bankAccounts`           | Comptes bancaires            | `@casier/banque`           | `banque`         |
| `purchases`              | Achats                       | `@casier/achats`           | `achats`         |
| `sales`                  | Ventes                       | `@casier/ventes`           | `ventes`         |
| `cashJournal`            | Journal de caisse            | `@casier/journal-caisse`   | `journal-caisse` |
| `releases`               | Nouveautés                   | `@casier/nouveautes`       | —                |
| `security`               | Sécurité de vos informations | `@casier/informations`     | —                |
| `news`                   | Actualités de votre cabinet  | `@casier/actualites`       | `actualites`     |

Chaque widget est un composant sans propriété qui charge ses propres données et ses textes, accompagné de sa fiche
`<nom>.widget.tsx` (`defineWidget` de `@casier/ui/widgets/define-widget` : icône, service, taille minimale, première visite, chargement ;
ADR 0018). Ajouter un widget : le composant et sa fiche dans `src/ui/widgets/` de son paquet, `widgets.<id>.name` et
`widgets.<id>.description` dans ses textes (fr, en), puis `npm run widgets` (registre `ui/widgets.generated.ts` et
dépendances de l'accueil) et `npm run i18n`. Rien à modifier à la main dans l'accueil. Un nouveau widget rejoint le
catalogue (masqué) chez les personnes qui ont déjà une disposition ; avec `firstVisit`, il s'affiche aussi à la
première visite.

## Structure

```
src/
  domain/
    layout.ts            COLUMNS, GRID, rowsFor, HomeLayout (x, y, w, h, visible), WidgetSpec (largeurs en fraction),
                         Grid ({ cols, specs }), sizesIn, layoutFor (enregistrée, adaptée ou première
                         visite), withLayouts, hasOwnLayout, firstVisitLayout, applyPlacements, placeWidget, nudgeWidget, hideWidget, showWidget,
                         placedWidgets (tassement, react-grid-layout/core), isDefaultLayout
  infrastructure/
    layout-store.ts      homeLayoutOf(compte) : dispositions par nombre de colonnes, telles quelles (createLocalStore)
  application/
    use-dashboard.ts     compteurs des raccourcis (e-mails et messages non lus)
    use-home-layout.ts   useHomeLayout() : layoutFor(grille), hasOwn(grille), save({ [colonnes]: disposition })
  ui/
    home-dashboard.tsx   raccourcis et grille (placement CSS grid : colonnes et lignes de chaque bloc)
    widgets.generated.ts registre généré par npm run widgets (ne pas modifier)
    widget-catalog.tsx   panneau latéral « Ajouter un widget » (bouton + et glisser-déposer)
    use-screen-columns.ts useScreenColumns() (seuils SCREENS) : colonnes pour la fenêtre (12 au rendu serveur)
    widgets.tsx          gridOf(colonnes), WidgetView (chargement à la demande, squelette, erreur et « Réessayer »), useWidgetInfo (nom, icône, droits)
    layout-editor.tsx    réglage de la disposition (react-grid-layout : déplacer, redimensionner)
  i18n/                  fr.json, en.json (espace « accueil » : raccourcis et réglage)
  page.tsx               route /
  settings-page.tsx      route /reglages-accueil
```

## Données et persistance

| Donnée      | Où                                                                                                            |
| ----------- | ------------------------------------------------------------------------------------------------------------- |
| Disposition | `casier.accueil.disposition.<compte>` (par personne, la même pour toutes ses entreprises) ; `normalizeLayout` |
| Blocs       | chaque bloc lit les données de son paquet (fichiers, actualités, chiffres de démonstration…)                  |

## Droits

Pas de service propre : l'accueil est ouvert à tous les rôles sauf l'invité (`hasHome`), qui arrive sur les fichiers
(`landingPath` de `@casier/core/routes`) ; son réglage est dans l'espace utilisateur, fermé aussi à l'invité. Les blocs et raccourcis suivent les services de la personne (`useServices().can`).

## Utilisé ailleurs

- `app/src/app/(app)/page.tsx` : `page` ; `app/src/app/(app)/reglages-accueil/page.tsx` : `settings-page`.

## Migration vers une vraie API

`infrastructure/layout-store.ts` devient un appel aux préférences de l'utilisateur (`GET`/`PUT`), lu par
`useHomeLayout` avec TanStack Query ; garder `normalizeLayout` pour la réponse. Les blocs suivent la migration de
leurs paquets.

## Points d'attention

- Rendu serveur avec la disposition de première visite (store à `null`) ; la disposition enregistrée arrive au
  premier rendu du navigateur.
- Un ancien format de disposition (liste ordonnée sans position) est remplacé par celle de la première visite.
- Chaque widget a sa limite d'erreur (`ErrorBoundary`) : un widget en échec (chargement ou rendu) affiche un message et
  « Réessayer », qui relance son import ; les autres widgets ne sont pas touchés.
- La grille interactive n'est montée qu'une fois sa largeur mesurée (`useContainerWidth`) ; elle est masquée sous `lg`.
