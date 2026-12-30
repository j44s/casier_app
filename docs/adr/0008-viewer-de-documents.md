# 0008. Viewer de documents : base @casier/preview, qualification, panneau et journal d'activité

- Statut : Acceptée
- Date : 2026-12-11 (regroupe les anciennes ADR 0008, 0010 et 0011 le 2026-12-15)

## Contexte

L'aperçu des fichiers était une fenêtre centrée où l'on pouvait lire un document, mais sans rien en dire. Dans les autres produits de
l'équipe, le viewer prend tout l'écran et sert à **qualifier** un document (de quoi il s'agit, informations utiles à
la comptabilité), puis à le **lire**, l'**envoyer** et savoir **ce qui lui est arrivé**. Casier doit offrir la même
expérience. Il faut aussi fixer où vivent ces informations et l'historique, qui peut les modifier, et séparer
l'aperçu générique (réutilisable ailleurs) de ce qui est propre aux documents.

## Décision

**Une base générique, `packages/preview` (`@casier/preview`)**, en couches comme un écran (ADR 0001) :

- `domain/file.ts` (`PreviewFile`, `previewKind`, `extension`, `formatBytes`), `domain/zoom.ts`, `domain/split.ts`
  (plan de découpe) ; `infrastructure/pdf-pages.ts` (pdf.js) et `application/use-pdf-pages.ts` ;
- `ui/preview-viewer.tsx` (fenêtre, bandeau, navigation ← →, zoom, corps, emplacement du panneau),
  `ui/preview-body.tsx`, `ui/split-view.tsx`, `ui/unsaved-guard.tsx` ; textes dans l'espace `preview`.
- **La base ne connaît pas ses panneaux** : `PreviewViewer` reçoit des emplacements `side` (panneau latéral, affiché,
  masqué et animé par la base, jamais démonté), `badge`, `description`, `headerActions`, `toolbarActions` et
  `takeover` (écran qui remplace le viewer, pour la découpe). `SplitView` rend le plan par `onValidate(plan)`.
- `arch:check` vérifie ses couches et lui interdit d'importer un écran.

**Les panneaux restent dans l'écran** : `features/documents/src/ui/viewer/document-viewer.tsx` (`items`, `index`,
`editable`, `stage`) assemble la base, les panneaux de `ui/viewer/side/`, « Document vu » et la découpe. Il sert à
l'explorateur, au dépôt, à la corbeille et à la messagerie (`@casier/documents/ui/viewer/document-viewer`).

**Mise en page** : bandeau sombre (nom, taille, date, position, fermer), barre d'outils (télécharger, zoom, ajuster,
panneau), document centré, panneau de 440 px à droite sur grand écran (≥ 1024 px), par-dessus le document en dessous.
Zoom en pourcentage de la taille ajustée ; le PDF reste dans la visionneuse du navigateur (`#toolbar=0`, `view=FitH`).

**Deux visages du panneau** (`stage`) :

- `deposit` (dépôt, « Classer maintenant ») : le formulaire de **qualification** (`side/qualification-panel.tsx`,
  règles dans `domain/qualification.ts`). Le type de document choisit une famille : `facture` (facture client ou
  fournisseur : tiers, échéance, montants, paiement, TVA…), `ticket` (catégorie, montant, règlement) ou `generique`
  (aucun champ propre). Toutes ont nom, date de pièce et commentaire. Le formulaire travaille sur un brouillon texte
  (`validateDraft`, `toQualification`).
- `browse` (par défaut) : trois onglets. **Informations** : fiche en lecture seule (type, statut de facture, montant,
  sections) ; « Modifier » ouvre le formulaire de qualification. **Email** : destinataires (`RecipientsInput` de
  `@casier/ui`), objet, message, envoi simulé et journalisé. **Activités** : frise par jour, filtres, détail des
  champs modifiés.

**Persistance côté serveur, sur le fichier** : `Item.qualification` par `PATCH /api/items/:id { qualification }`,
revérifiée par le serveur avec les mêmes règles (`sanitizeQualification`) ; `Item.seenAt` / `seenBy` pour
« Document vu » (journalisé, sans changer la date de modification).

**Journal d'activité écrit par le serveur** : `STORAGE_DIR/activity.json` (5 000 entrées au plus), écritures
sérialisées et atomiques (`server/journal.ts`, partagé avec la corbeille). Les fonctions de `server/storage.ts` qui
font l'action ajoutent l'événement : `deposited`, `split`, `renamed`, `moved`, `qualified` / `updated` /
`unqualified`, `paid` (ADR 0012), `seen` / `unseen`, `trashed`, `restored`, `emailed`. `Activity` est une union
discriminée par `kind` ; une modification est une liste de `FieldChange` en valeurs brutes, traduites par
l'interface (ADR 0009). Routes : `GET /api/items/:id/activity`, `POST /api/items/:id/email`.

**Découpe d'un PDF** : « Découper » remplace le viewer par les miniatures des pages, regroupées en blocs (un bloc = un
futur document) ; couper, rattacher, déplacer, tourner, retirer. `POST /api/items/:id/split` revérifie le plan, crée
les PDF avec `pdf-lib` dans le même dossier et met l'original à la corbeille. Miniatures par `pdfjs-dist`
(≥ 6.2.108), chargé à la demande, sans clignotement (rendu hors écran, cache, animations FLIP coupées si le système
demande moins de mouvement).

**Droits** : qualifier, « Document vu » et « Modifier » demandent `documents.update` ; créer un tiers depuis le
panneau `documents.create` ; découper `documents.create` et `documents.delete` ; lire l'activité et envoyer un email,
seulement de pouvoir voir le fichier. Le serveur vérifie, l'interface suit (`editable`). Corbeille, messagerie et
invité : panneau en lecture seule. Fermer le viewer ou changer de fichier avec une saisie en cours demande
confirmation.

## Conséquences

- La même expérience que les autres produits ; un autre écran peut afficher un fichier avec ses propres panneaux sans
  dépendre de `documents`.
- Les règles sont pures et partagées entre navigateur et serveur ; qualification et historique suivent le fichier
  (renommage, déplacement, corbeille) et ne peuvent pas être falsifiés par le navigateur.
- Un nouveau type « générique » ne demande qu'une ligne dans `DOCUMENT_TYPES` ; une nouvelle famille de formulaire
  touche le type `Qualification`, la validation et le panneau.
- Coûts : `GET /api/items` renvoie toutes les qualifications ; chaque lecture d'activité relit tout `activity.json`
  (un vrai backend indexera par fichier) ; l'envoi d'email n'est qu'une trace ; chaque ajout au bandeau passe par une
  prop de la base.
- Non traité : circuit de validation des factures (à approuver → à payer), utilisation de la qualification dans la
  recherche, classement automatique d'une facture dans le dossier du tiers.

## Alternatives écartées

- Fenêtre centrée et `Sheet` pour la qualification : deux couches superposées, document trop petit pendant la saisie.
- Un formulaire par type de document : trop de formulaires presque identiques ; trois familles suffisent.
- Qualification ou historique dans le navigateur : propres à un navigateur, falsifiables, non vérifiés par le serveur.
- Historique stocké dans `Item` : `GET /api/items` renverrait l'historique de tous les fichiers.
- Textes d'activité construits par le serveur : impossibles à traduire (ADR 0009).
- Découper dans le navigateur puis importer : l'original resterait, les droits ne seraient vérifiés que par fichier.
- La base dans `packages/core` (sans React) ou `packages/ui` (design system générique), ou les panneaux dans
  `@casier/preview` (cycle avec `documents`), ou tout dans `documents` (séparation non vérifiée).
