# 0018. Accueil : widgets dans leurs paquets, registre généré, disposition libre

- Statut : Acceptée
- Date : 2026-12-14 (regroupe les anciennes ADR 0018, 0019 et 0020 le 2026-12-15 ; modifiée le 2026-12-15 : une fiche
  peut déclarer plusieurs widgets ; catalogue en panneau latéral, ajout par glisser-déposer ;
  widget déplacé par tout son bloc, redimensionné par ses quatre bords et ses quatre coins ; tailles en fraction de la
  grille, une disposition par taille d'écran ; plus de taille par défaut, le widget s'adapte à la taille donnée)

## Contexte

L'accueil assemble des blocs qui appartiennent à d'autres écrans (fichiers à classer, actualités, chiffres…). Chacun
doit pouvoir ranger son accueil comme l'écran d'un téléphone : placer chaque bloc, le redimensionner en largeur et en
hauteur sans descendre sous une taille minimale, le masquer. Ajouter un bloc ne doit pas obliger à modifier l'accueil
à plusieurs endroits (registre, identifiants, tailles, textes), et le code d'un bloc masqué ne doit pas être chargé.

## Décision

- **Un widget = un composant du paquet de son écran ou module**, dans `src/ui/widgets/`, qui charge ses données et
  ses textes. Il remplit sa case (`h-full`) et s'adapte à sa largeur par requêtes de conteneur (`@container`). Les
  briques communes (`CountCard`, `AmountCard`) sont dans `@casier/ui`.
- **Des fiches à côté des composants** : `<nom>.widget.tsx`, export par défaut de `defineWidget`, sous deux formes.
  Chaque identifiant est unique dans l'application.
  - **Un widget** : le nom du fichier donne l'identifiant (`to-sort.widget.tsx` → `toSort`).

  ```tsx
  export default defineWidget({
    icon: Newspaper,
    service: "actualites", // null : visible de tous
    min: { w: "1/3", px: 120 }, // taille minimale : fraction de la largeur, hauteur en pixels
    // firstVisit: { order: 1, w: 1, px: 240 }, → rang et taille de départ à la première visite ; absent : catalogue
    load: () => import("./news-widget").then((m) => ({ default: m.NewsWidget })),
  });
  ```

  - **Un tableau** : plusieurs widgets d'un même paquet dans une fiche, chacun avec son `id` écrit en texte littéral
    (lu par le script, sans exécuter la fiche). Le nom du fichier ne sert plus d'identifiant.

  ```tsx
  // features/informations/src/ui/widgets/informations.widget.tsx
  export default defineWidget([
    { id: "banner", icon: Megaphone, service: null, min: { … }, firstVisit: { order: 1, w: 1 }, load: … },
    { id: "security", icon: ShieldAlert, service: null, min: { … }, firstVisit: { order: 2, w: 1, px: 240 }, load: … },
  ]);
  ```

- **Le socle est dans `packages/ui/src/widgets/`** (`defineWidget` et ses types), sans aucun widget : une brique
  partagée n'importe jamais un écran.
- **Le registre est généré** par `npm run widgets` (`scripts/widgets.mjs`) dans
  `features/accueil/src/ui/widgets.generated.ts`, avec les dépendances de l'accueil ; il extrait chaque widget de sa
  fiche par `widgetOf(fiche, id)`. `npm run typecheck` échoue s'il n'est pas à jour, si deux widgets ont le même
  identifiant, si une entrée d'un tableau n'a pas d'`id` littéral en camelCase, ou si un nom ou une description manque.
- **Nom et description** dans les textes du paquet du widget : `widgets.<id>.name` et `widgets.<id>.description`.
- **Grille selon l'écran** : 12 colonnes à partir de 1280 px de large, 8 à partir de 1024, 6 à partir de 640, 4 en
  dessous (`ui/use-screen-columns.ts`). Lignes de 8 px, espace vertical de 16 px pris en bas de chaque case. Les
  largeurs d'une fiche sont des **fractions de la grille** (`"1/4"`, `"1/3"`, `"1/2"`, `1`), converties pour chaque
  nombre de colonnes (arrondi à la colonne au-dessus, au moins une) ; les hauteurs restent en pixels.
- **Une disposition par taille d'écran** : `{ id, x, y, w, h, visible }` en cases, dans
  `features/accueil/src/domain/layout.ts`, qui reçoit la grille (`{ cols, specs }`) en paramètre et ne connaît aucun
  widget. Enregistrées par personne, par nombre de colonnes (`casier.accueil.disposition.<compte>` :
  `{ "12": […], "4": […] }` ; l'ancienne liste est reprise pour 12 colonnes). Une taille jamais réglée suit la
  disposition enregistrée la plus proche (la plus large d'abord), adaptée : mêmes widgets dans le même ordre, largeurs
  proportionnelles (au moins la largeur minimale), replacés en lignes. Le store ne vérifie que la forme ; la
  remise d'aplomb se fait d'après le registre.
- **Réglage** (`/reglages-accueil`) : `react-grid-layout` v2 (dépendance de `@casier/accueil` seulement) pour
  déplacer (en saisissant tout le widget, sauf ses boutons), redimensionner (bords gauche et droit : largeur ;
  haut et bas : hauteur ; coins : les deux), tasser et faire respecter les minimums ; `react-grid-layout/core` pour le tassement à
  l'affichage. En haut du plan de travail, la **taille d'écran réglée** (Grand écran 12, Portable 8, Tablette 6,
  Mobile 4 ; celle de l'écran utilisé d'abord), affichée à une largeur proche de cet écran. Clavier : flèches
  (déplacer), Maj + flèches (redimensionner), Suppr (retirer). Les changements forment un brouillon par taille
  d'écran, tous validés par « Enregistrer ». Sur l'accueil, une CSS grid reprend les cases de la grille de l'écran.
- **Catalogue « Ajouter un widget »** : panneau latéral du réglage, ouvert par un bouton de la barre du bas (et
  d'emblée par `/reglages-accueil?ajouter`, lien de l'accueil vide), comme l'aperçu de la découpe d'un PDF : à droite
  du plan de travail en grand écran, par-dessus sur petit écran. Un widget s'ajoute par son bouton « + » (en bas de la
  grille) ou en le glissant sur la grille, à la case visée et à sa taille minimale (glisser-déposer HTML5 reçu par
  `react-grid-layout`, `dropConfig` ; grand écran seulement, comme la grille).
- **Une taille minimale, pas de taille par défaut** : un widget ajouté (bouton ou glisser-déposer) arrive à sa taille
  minimale, puis la personne l'agrandit à son goût. Le widget **adapte son affichage à la taille qu'on lui donne** :
  l'accueil l'entoure de `WidgetSizeProvider`, qui lui fournit sa case (`w`, `h`), le nombre de colonnes de la grille
  et sa taille en pixels, mesurée ; il la lit par `useWidgetSize()` et choisit une variante par
  `widgetVariant(taille, { compact: { maxHeight: 150 }, large: { minWidth: 560, minShare: 0.5 } }, "normal")`
  (première variante dont les seuils sont atteints, sinon la valeur de repli ; `@casier/ui/widgets/widget-size`).
- **Première visite** : seulement les widgets qui ont un `firstVisit`, dans l'ordre de leur rang, à leur taille de
  départ (`w`, `px`, sinon leur taille minimale) : c'est le choix du produit, la personne le change ensuite. Au départ : « Vos factures
  fournisseurs » et Sécurité. Les autres sont dans le catalogue du réglage.
- **Droits** : un widget dont le service n'est pas accordé n'est ni affiché sur l'accueil, ni proposé au catalogue.
  L'invité n'a pas d'accueil (`hasHome`) : la page d'arrivée de son rôle (`landingPath`) est l'écran Fichiers.
- **Nouveau widget** chez une personne qui a enregistré sa disposition : il rejoint le catalogue, sans s'afficher.
- **Chargement à la demande** : seul le code des widgets affichés est chargé (`React.lazy`), avec un état d'attente
  et un message d'erreur par widget, pour qu'un widget en échec ne bloque pas l'accueil.

## Conséquences

- Ajouter un widget = un composant, une fiche, ses textes, puis `npm run widgets` et `npm run i18n` ; le code écrit à
  la main dans l'accueil ne change pas. Un écran fait évoluer son widget sans toucher à l'accueil.
- Mise en page libre et fidèle au réglage (les vrais widgets y sont affichés). Un widget trop petit pour son contenu
  défile ; minimum de 120 px de haut, largeur minimale propre à chacun.
- `react-grid-layout` n'a pas de clavier : les commandes clavier sont faites par l'écran (`nudgeWidget`).
- Une même largeur en fraction donne peu de colonnes sur mobile (`"1/4"` de 4 colonnes = 1 colonne) : choisir des
  minimums qui restent lisibles sur 4 colonnes. Sur mobile, les widgets ont une hauteur fixe (plus d'empilement à
  hauteur naturelle) et la grille se règle au toucher.
- Retirer ou ajouter un widget ne vaut que pour la taille d'écran réglée, une fois celle-ci enregistrée ; une taille
  jamais réglée suit les autres.
- Renommer une fiche à un seul widget, ou changer un `id` dans un tableau, change l'identifiant : le widget retourne
  au catalogue chez ceux qui l'affichaient. Passer d'une forme à l'autre en gardant les identifiants est sans effet.
- Une fiche en tableau regroupe les widgets d'un sujet, mais chacun reste chargé à part (`load` par widget).
- Une disposition à un ancien format est remplacée par celle de la première visite.
- Un fichier généré et un script de plus à maintenir. Le chargement à la demande ajoute un court état d'attente.
- Un nouveau widget passe inaperçu tant qu'on n'ouvre pas le réglage ; une annonce pourra être ajoutée plus tard.

## Alternatives écartées

- Une taille par défaut dans chaque fiche : un second réglage à tenir à jour par taille d'écran, alors que la personne
  choisit elle-même la taille ; le widget s'adapte à celle qu'on lui donne.
- Requêtes de conteneur CSS seules (`@container`) : suffisent pour la mise en page, mais pas pour changer de contenu
  (texte court, éléments retirés) ; elles restent utilisables à côté de `useWidgetSize`.

- Largeurs en colonnes sur 12 : n'ont pas de sens sur une grille de 8, 6 ou 4 colonnes.
- Nombre de colonnes choisi par la personne : une seule disposition, mais trop large ou trop serrée selon l'écran.
- Une seule disposition recalculée pour chaque écran : on ne pourrait pas ranger son mobile autrement que son bureau.

- Catalogue sous la grille : il faut défiler pour le trouver, et on ne voit plus la grille en choisissant.

- Garder les widgets dans l'accueil, ou dans un paquet commun : il devrait connaître les données et textes de tous les
  écrans, ou importer des écrans depuis `packages/`, ce que l'architecture interdit.
- `@dnd-kit` (ordre et largeur seulement, essayé d'abord) : il faudrait écrire le redimensionnement et le placement
  en deux dimensions. `gridstack.js` : pensé hors React. Glisser-déposer HTML5 natif : ni clavier ni tactile.
- Scan par le bundler (`import.meta.glob`) ou enregistrement à l'exécution : liés à l'outil ou à l'ordre des
  imports, sans contrôle des doublons ni des textes à la compilation.
- Registre écrit à la main : rien ne signale un oubli de texte, et chaque widget touche à l'accueil.
- Seulement des tableaux, avec `id` obligatoire partout : plus lourd pour le cas courant d'un widget par fichier.
- Identifiants d'un tableau calculés (`id: \`${prefixe}…\``) : le script devrait exécuter la fiche (et ses imports)
  pour les connaître ; un texte littéral se lit sans rien exécuter.
