# @casier/documents — Fichiers

Explorateur de fichiers de l'espace entreprise (`/documents`, libellé « Fichiers ») : deux espaces (partagé, privé),
dossiers typés, aperçu, import, corbeille avec historique. C'est le **seul écran qui a déjà une vraie API HTTP**
(routes `/api/*`, stockage sur disque) : il sert de **modèle cible** aux autres écrans quand ils quitteront le
localStorage (ADR 0003).

## Parcours

- **Explorateur** (`page.tsx` → `ui/casier-app.tsx`) : onglets « Fichiers partagés » / « Fichiers privés » (privé :
  adhérent seulement), fil d'Ariane, vues Icônes et Colonnes (`ui/finder-views.tsx`), tri, recherche dans le dossier,
  sélection multiple, glisser-déposer vers un dossier, menu contextuel. L'emplacement est dans l'URL (`?dossier=…`, `espace=prive`, `corbeille=1`) ;
  `fichier=<id>` ouvre l'aperçu de ce fichier à l'arrivée, puis disparaît de l'adresse.
- **Nouveau dossier** (`ui/new-folder-dialog.tsx`) : à la racine, choix d'une base (client, fournisseur, banque) ;
  dans un sous-dossier, modèles de création (standard, exercice, mois, tiers, projet) qui créent plusieurs dossiers.
- **Renommer / déplacer** : `ui/name-dialog.tsx`, `ui/move-dialog.tsx` (noms en double refusés, pas de déplacement
  dans un sous-dossier de soi-même).
- **Viewer plein écran** (`ui/viewer/document-viewer.tsx`, ADR 0008) : la **base** vient de
  `@casier/preview` (`PreviewViewer` : bandeau avec nom du fichier, précédent / suivant, fermer ; barre d'outils avec
  télécharger, zoom, ajuster à la largeur, afficher le panneau ; document sur fond sombre : images, PDF, vidéo, audio,
  texte sur 512 Ko). Cet écran y ajoute l'entreprise, la description (taille, pages, date), « Document vu », le bouton
  « Découper » et son **panneau latéral** (`ui/viewer/side/document-panel.tsx`, ADR 0008) :
  - **pendant le dépôt** (`stage="deposit"`) : formulaire de **qualification** (`ui/viewer/side/qualification-panel.tsx`) :
    d'abord le seul « Type de document », puis le formulaire de sa famille (facture, ticket de caisse ou générique),
    « Annuler » / « Enregistrer » ;
    sur une facture, TTC, TVA et HT se contrôlent entre eux pendant la saisie (`amountCalculationErrors`) : si les
    trois ne concordent pas, « Erreur de calcul » sur les trois ; si le montant à déduire dépasse le TTC, sur les
    deux champs en cause. Quand deux sont remplis, le troisième est **suggéré** (« Calculé : … · Utiliser »,
    `useAmountBreakdown`), jamais rempli d'office ;
  - **ailleurs** : onglets **Informations** (fiche en lecture seule, statut de facture, « Modifier » ou crayon d'une
    section → formulaire, puis retour à la fiche), **Email** (envoi simulé, fichier joint ou lien) et **Activités**
    (vue « Cycle de vie » par défaut : étapes reçu → classé → à payer / à encaisser → payé / encaissé → traité, ou
    « vu » pour une pièce sans facture, calculées par `domain/lifecycle.ts` ; vue « Journal » : journal du serveur,
    filtres) ; interrupteur **« Document vu »** dans le bandeau ;
  - **paiement d'une facture** (ADR 0012) : sur une facture non soldée, la fiche propose « Payer » (facture
    fournisseur : paiement Bridge simulé) et « Déclarer un paiement » (saisie manuelle, paiement partiel possible ; « Déclarer un encaissement » sur une facture
    client, avec les libellés « À encaisser », « Encaissée »).
    Ces deux volets viennent de `@casier/banque` (`ui/payment/*`) ; ils remplacent les onglets jusqu'au retour. Les
    paiements s'affichent dans « Paiement et traitement », et la facture passe « Partiellement payée » puis
    « Payée ». Droits `documents.update` et `banque.update` ;
  - dans les deux cas : confirmation avant de perdre une saisie. Lecture seule sans `documents.update`, dans la corbeille et la messagerie.
- **Découper un PDF** (`SplitView` de `@casier/preview`, bouton « Découper » du viewer pour un PDF de plusieurs pages ;
  enregistrement par `useSplitDocument`) : miniatures
  des pages (pdf.js) regroupées en documents ; couper entre deux pages, rattacher deux documents, glisser une page
  (ou la déplacer avec ‹ ›) vers une autre place ou un nouveau document, tourner, retirer ; « Une page par
  document », « Toutes les 2 pages ». Un clic sur une page l'affiche en grand dans un bloc flottant à droite (page
  précédente / suivante, tourner, retirer). « Valider » crée les documents dans le même dossier
  (« nom - partie N.pdf ») et met l'original à la corbeille. Droits `documents.create` et `documents.delete`.
  Transitions sans clignotement : squelette au premier rendu, rotation animée, pages qui glissent à leur place (ADR 0008).
- **Corbeille** (`ui/trash-view.tsx`, `ui/trash-history.tsx`) : une par espace, restauration (à sa place, dans un
  chemin recréé ou dans « Documents à classer »), suppression définitive, vider, journal des actions.
- **Hors de l'écran**, dans la barre d'application (`app/src/components/shell/app-actions.tsx`) :
  `ui/search-dialog.tsx` (bouton « Rechercher », ⌘K) et `ui/upload-dialog.tsx` (bouton « Déposer »).
- **Recherche** (`ui/search-dialog.tsx`, règles dans `domain/search.ts`, données par `application/use-search.ts`) :
  porte sur les vrais fichiers du casier, chargés à l'ouverture de la fenêtre : formats du dépôt seulement (filtres
  **PDF, PNG, XML**), hors corbeille, espace privé pour l'adhérent seulement. Le texte est cherché dans le nom du
  fichier et de ses dossiers. Les **suggestions** viennent des fichiers déposés : les premiers mots les plus
  fréquents des noms (« Facture », « Relevé »…) puis les tiers qui ont le plus de fichiers, au moins deux fois chacun.
  Choisir un résultat ouvre `/documents?dossier=…&fichier=…`.
- **Dépôt** (`ui/upload-dialog.tsx`, cartes dans `ui/upload-file-card.tsx`, règles dans `domain/import-rules.ts`) :
  - Formats acceptés : **PDF, PNG et XML** seulement. Le sélecteur laisse tout choisir : le format est
    contrôlé pendant la vérification, comme la taille et le contenu, et le fichier passe alors en erreur. Limites : 50 Mo par fichier, 50 fichiers
    et 200 Mo par dépôt (les fichiers au-delà du 50ᵉ ne sont pas ajoutés ; au-delà de 200 Mo, ils sont en erreur).
  - Chaque fichier porte des pastilles qui se chevauchent, comme un groupe d'avatars : vert pour une facture
    Factur-X (PDF, ou XML « CrossIndustryInvoice »), orange pour un avertissement, rouge pour un doublon. Pendant
    l'analyse, chaque contrôle a sa pastille de chargement (icône estompée dans un anneau qui tourne).
  - **Erreurs** (pas importés) : doublon (même contenu qu'un fichier du casier ou plus haut dans la liste), fichier
    non conforme (`domain/conformity.ts` : contenu qui ne correspond pas à l'extension, PDF ou XML tronqué, PNG
    illisible), format non accepté, trop volumineux, vide, dépôt plein. « Retirer les N fichiers non importables »
    les enlève d'un coup.
  - Une alerte (`Alert` « warning » de `@casier/ui`) rappelle, sous le résumé, que seuls les fichiers prêts sont
    importés : nombre d'erreurs, de doublons et de fichiers à vérifier, ou vérification en cours.
  - **Avertissements** (« À vérifier », pas importés non plus : seuls les fichiers « Prêt » le sont) : PDF protégé par mot de passe, image de faible résolution
    (moins de 300 000 pixels) ou trop sombre, même nom qu'un fichier du casier avec un autre contenu (nouvelle
    version ?).
  - Deux actions importent les fichiers valides dans « Documents à classer » (désactivées tant qu'une vérification
    tourne ou si aucun fichier n'est importable) : « Classer plus tard » ferme le dépôt (le message propose
    « Classer »), « Classer maintenant » ouvre le viewer sur les fichiers importés, panneau de qualification ouvert
    (« 1 / N », précédent / suivant). Sans `documents.update`, seule « Classer plus tard » est proposée.

## Structure

```
src/
  domain/                    types et règles pures, partagés par le navigateur ET le serveur
    item.ts                  Item, ItemPatch
    tree.ts                  ItemMap, pathTo, countFiles, canMoveInto, nameKey, duplicateNameError
    format.ts                formatDate, fileKind, KIND_COLORS (+ formatBytes, extension réexportés de @casier/preview)
    finder.ts                vues de l'explorateur, tri (sortItems), kindLabel
    folder-types.ts          bases (client, fournisseur, banque), couleurs, modèles de création
    private-folder.ts        espaces partagé / privé, canSeePrivate
    trash.ts                 TrashEntry, TrashEvent, RestoreResult, TRASH_DAYS, daysLeft
    inbox.ts                 INBOX_NAME (« Documents à classer »)
    duplicate.ts             duplicatesOf : fichiers dont le contenu a la même empreinte
    conformity.ts            conformityError (signature selon l'extension, PDF / XML complets), isProtectedPdf
    import-rules.ts          dépôt : formats (PDF, PNG, XML), limites, depositError, avertissements, similarOf
    search.ts                recherche : searchEntries, matchEntries, searchTypeOf, searchSuggestions
    qualification.ts         types de documents, familles de formulaire, brouillon, validateDraft, toQualification,
                             sanitizeQualification (serveur), invoiceFolders, invoiceStatus
    activity.ts              Activity (journal d'un fichier), qualificationActivities, withDeposit, filtres
    lifecycle.ts             lifecycleOf : étapes du cycle de vie (fichier + journal), sans rien enregistrer de plus
    email.ts                 EmailDraft, validateEmail, parseEmail (serveur)
  infrastructure/
    documents-api.ts         client HTTP (fetch, XHR pour la progression d'import) + fileUrl
    finder-view-store.ts     Store de la vue choisie (localStorage)
    factur-x.ts              détection Factur-X simulée (latence, recherche de marqueurs dans le PDF)
    content-hash.ts          hashFile : empreinte SHA-256 d'un fichier dans le navigateur (Web Crypto)
    file-probe.ts            probeFile : lit le début et la fin d'un fichier (conformité, PDF protégé)
    image-quality.ts         measureImage : dimensions et luminance d'une image (navigateur)
  application/
    use-items.ts             useItems ({ enabled }), useUpdateItem, useAddFolder, itemsKey, addToItems (+ documentsApi, fileUrl)
    use-trash.ts             useTrash, useTrashHistory, useTrashItems, useRestoreItems, usePurgeItems, useEmptyTrash
    use-upload.ts            useUpload (liste avec progression globale), useUploadFile, detectFacturX, inspectFile
    inspect-file.ts          inspectFile : vérification d'un fichier avant dépôt (conformité, empreinte, qualité)
    use-finder-view.ts       useFinderView
    use-qualification.ts     useQualify (enregistrement), useInvoiceFolders (tiers d'une facture, création)
    use-split.ts             useSplitDocument (découpe ; le plan et pdf.js sont dans @casier/preview)
    use-activity.ts          useActivity, useSendEmail, useSeen (« Document vu »)
    use-search.ts            useSearchEntries : fichiers et suggestions de la recherche
  i18n/                      fr.json, en.json (espace de noms « documents », textes du panneau) ; messages.ts généré
  ui/                        casier-app, finder-views, file-icon, dialogues, corbeille, recherche, dépôt
    viewer/
      document-viewer.tsx    assemble la base (@casier/preview) avec les panneaux, « Document vu » et la découpe
      side/                  panneaux latéraux (sides) : document-panel, qualification-panel, info-tab, email-tab,
                             activity-tab, use-formatters
  server/                    `server-only`
    storage.ts               stockage disque, règles d'accès, corbeille, journaux, activité, envoi d'email
    journal.ts               createJournal : journal JSON sérialisé (corbeille, activité)
    viewer.ts                compte de la requête (cookie de session)
    http.ts                  errorResponse, parseParentId
    routes/*.ts              handlers des routes /api (réexportés par app/src/app/api/**/route.ts)
  page.tsx                   explorateur (route /documents)
```

## Le modèle « vraie API » (à reproduire dans les autres écrans)

```
ui/ ──▶ application/ (TanStack Query) ──▶ infrastructure/documents-api.ts ──HTTP──▶ server/routes/* ──▶ server/storage.ts
              │                                                                                              │
              └──────────────────────────────▶ domain/ ◀────────────────────────────────────────────────────┘
```

1. **Client HTTP en `infrastructure/`** (`documents-api.ts`) : un objet `documentsApi` dont chaque méthode appelle une
   route et renvoie un type du `domain/` (`Item`, `TrashEntry`…). Il transforme les erreurs `{ error }` du serveur
   en `Error` lisibles. Pas de React, pas de cache, pas de message à l'utilisateur.
2. **TanStack Query en `application/`** : les hooks (`useItems`, `useTrashItems`…) choisissent les clés de cache
   (`itemsKey = ["items"]`, `["trash", espace]`), font les mises à jour optimistes (`useUpdateItem`), invalident
   après une mutation et affichent les messages (`toast`). Ils gardent la même signature quelle que soit la source :
   c'est ce qui permet à `ui/` de ne pas bouger.
3. **Handlers serveur en `server/routes/`** : un fichier par route, qui lit la requête, identifie le compte
   (`currentViewer`), appelle `server/storage.ts` et renvoie du JSON (`errorResponse` pour les erreurs). Les fichiers
   `app/src/app/api/**/route.ts` se contentent de les réexporter (ADR 0001).
4. **Le `domain/` est commun** : `server/storage.ts` utilise les mêmes types et règles (`nameKey`, `expiresAt`,
   `spaceOf`…) que le navigateur.

| Route                             | Handler                   | Client (`documentsApi`)   |
| --------------------------------- | ------------------------- | ------------------------- |
| `GET /api/items`                  | `routes/items.ts`         | `list`                    |
| `POST /api/items`                 | `routes/items.ts`         | `createFolder`            |
| `PATCH`, `DELETE /api/items/:id`  | `routes/item.ts`          | `update`, `trash`         |
| `POST /api/items/:id/split`       | `routes/split.ts`         | `split`                   |
| `GET /api/items/:id/activity`     | `routes/item-activity.ts` | `activity`                |
| `POST /api/items/:id/email`       | `routes/item-email.ts`    | `sendEmail`               |
| `POST /api/items/:id/payments`    | `routes/item-payment.ts`  | `addPayment`              |
| `POST /api/upload` (multipart)    | `routes/upload.ts`        | `upload`                  |
| `GET /api/files/:id[?download=1]` | `routes/file.ts`          | `fileUrl` (lien direct)   |
| `GET`, `DELETE /api/trash?space=` | `routes/trash.ts`         | `listTrash`, `emptyTrash` |
| `GET /api/trash/history?space=`   | `routes/trash-history.ts` | `trashHistory`            |
| `DELETE /api/trash/:id`           | `routes/trash-item.ts`    | `purge`                   |
| `POST /api/trash/:id/restore`     | `routes/trash-restore.ts` | `restore`                 |

`PATCH /api/items/:id` accepte `name`, `parentId`, `qualification` (`null` pour la retirer) et `seen`.

## Données et persistance

- **Fichiers** : sur le disque du serveur, dans `STORAGE_DIR` (par défaut `./storage`, depuis `app`) :
  `index.json` (métadonnées), `files/<id>` (contenus), `journal.json` (historique de la corbeille), `activity.json`
  (activité des fichiers, écrite par le serveur à chaque action). Taille maximale
  d'un import : `MAX_UPLOAD_MB` (200 Mo par défaut ; le dépôt de la barre d'application limite à 50 Mo).
  `npm run seed:reset` (`scripts/seed-demo.mjs`) efface tout et recrée la démonstration : PDF d'une à six pages
  (factures, devis, contrats, relevés, scans à découper), tickets de caisse au format ticket, fichiers divers (uniquement PDF, PNG et XML, comme le dépôt), espace
  privé, quelques documents déjà qualifiés. Le serveur relit l'index tout seul. Il recrée aussi, à la racine du projet, `test-import/` : des fichiers à déposer,
  rangés par résultat attendu : `1 - Valides` (photos, XML Factur-X, PDF de 3 pages, extension en majuscules),
  `2 - Avertissements` (PDF protégé, photos petites ou sombres, homonyme d'une facture du casier), `3 - Erreurs`
  (fichiers renommés, PDF et XML tronqués, binaire en .xml, fichier vide), `4 - Doublons` (copies exactes de
  fichiers du casier, dont une renommée et une Factur-X, et deux fichiers identiques entre eux) et
  `5 - Extensions refusées` (csv, txt, jpg, docx, xlsx, zip, json, sans extension). Seul le cas « plus de 50 Mo »
  n'a pas de fichier : `mkfile -n 51m "Gros scan.pdf"`.
- **Empreinte** : chaque fichier a un `hash` (SHA-256 du contenu, hexadécimal), calculé par le serveur à l'import et
  à la découpe, par le script de démonstration, et rajouté au chargement pour les fichiers qui n'en ont pas. Le
  dépôt calcule la même empreinte dans le navigateur et la compare à la liste.
- **Navigateur** :

| Donnée               | Clé localStorage     | Portée                    |
| -------------------- | -------------------- | ------------------------- |
| Vue de l'explorateur | `casier.finder.view` | navigateur (tous comptes) |

La vue est enregistrée en texte brut (`icons`, `columns`), pas en JSON : `finder-view-store.ts` implémente donc
`Store` à la main au lieu d'utiliser `createLocalStore`. Côté serveur, la vue vaut `icons`.

## Droits

- Service `documents` (`packages/core/src/services.ts`) : `read` (parcourir, ouvrir), `create` (dossiers, import),
  `update` (renommer, déplacer), `delete` (corbeille). Vérifiés dans l'interface (`useServices().can`).
- Services `recherche` et `depot` : boutons « Rechercher » et « Déposer » de la barre d'application.
- Règles appliquées **par le serveur** (`server/storage.ts`) selon le compte du cookie : l'espace privé n'est jamais
  envoyé qu'à l'adhérent ; les actions sont limitées au périmètre du rôle (`viewer.documentActions`, d'après
  `actionsFor` de `@casier/core/services`) : un invité ne fait que lire (création, import, renommage, déplacement,
  corbeille refusés en 403). Les règles « invité » plus anciennes (corbeille limitée à ses propres dépôts, pas de
  suppression définitive) restent en place si on élargit un jour son périmètre.
- Sans le droit `delete`, le bouton « Corbeille » est masqué et `?corbeille=1` affiche l'explorateur.

## Utilisé ailleurs

- `@casier/accueil` : widget `toSort` (« Documents à classer »), par le registre des widgets (ADR 0018).

Cet écran utilise `@casier/banque` (format et validation des paiements, `PaymentMeans`, volets de paiement du
viewer) ; `@casier/banque` n'importe jamais cet écran.

- `app/src/app/api/**/route.ts` : réexportent `server/routes/*`.
- `app/src/components/shell/app-actions.tsx` : `ui/search-dialog`, `ui/upload-dialog`.
- `features/accueil` : `useItems`, `INBOX_NAME`.
- `features/messagerie` : `ExtensionIcon`, `DocumentViewer` (`ui/viewer/document-viewer`, lecture seule), `useItems`, `useUploadFile` (pièces jointes),
  `formatBytes`, `formatDate`, `Item`.
- `features/session-loader` : préchargement de la liste (`itemsKey`, `documentsApi.list`).
- `features/donnees-personnelles` : export RGPD (`documentsApi.list`, `fileUrl`, `pathTo`, `Item`).

## Migration vers une vraie API

L'API existe déjà ; brancher un vrai backend (GED, stockage objet) ne touche que le serveur :

1. Remplacer `server/storage.ts` par un accès à la base de données / au stockage objet, en gardant les mêmes fonctions
   (`listItems`, `createFolder`, `saveUpload`, `trashItem`, `restoreItem`…) et les mêmes `StorageError` (statut HTTP).
2. `server/viewer.ts` : lire la vraie session au lieu du cookie de démonstration.
3. Les droits par service (`documents.create`…) ne sont aujourd'hui vérifiés que dans l'interface : les vérifier
   aussi dans les handlers de `server/routes/`.
4. `infrastructure/documents-api.ts` ne change que si les routes changent (autre hôte, pagination…) ;
   `application/`, `ui/` et `domain/` ne bougent pas.
5. `infrastructure/factur-x.ts` devient un appel au vrai service d'analyse (même signature `detectFacturX(file)`).
6. La vue de l'explorateur peut rester dans le navigateur, ou devenir une préférence du compte.

## Points d'attention

- Qualification (`Item.qualification`) : vérifiée par le serveur avec les règles du formulaire
  (`sanitizeQualification`) ; le dossier d'une facture doit être un tiers (sous-dossier direct d'une racine client ou
  fournisseur) du même espace. La liste proposée vient désormais de `@casier/tiers` (`/api/tiers`, ADR 0019), et le
  dossier porte `tierId?: string` (créé à la demande si absent). Elle n'est pas encore exploitée ailleurs (recherche, filtres).
- Paiements (`Item.payments`, `POST /api/items/:id/payments`, `addPayment` de `server/storage.ts`) : seulement sur
  une facture (`kind: "facture"`) non soldée ; montant au plus égal au reste à payer (`parsePaymentRecord` de
  `@casier/banque/domain/payment`). Quand les paiements couvrent le montant, le serveur renseigne `paymentDate` et
  journalise l'activité `paid`. Un paiement ne se modifie ni ne se supprime (pas d'avoir pour l'instant).
- `GET /api/items` renvoie **tous** les éléments visibles ; filtres, tri et arborescence se font côté client
  (`domain/tree.ts`, `domain/finder.ts`). À paginer si le volume grandit.
- `features/session-loader` précharge la liste avec `itemsKey` : ne pas renommer cette clé sans le mettre à jour.
- Tout fichier sans dossier va dans « Documents à classer » (`INBOX_NAME`), recréé par le serveur si besoin.
- `GET /api/files/:id` sert les types sûrs en `inline` (sinon `attachment`), gère `Range` (vidéo, audio) et pose une
  CSP `sandbox` sauf pour les PDF.
- L'import passe par XHR (et non `fetch`) pour suivre la progression.
- Le serveur refuse aussi un fichier non conforme (415, même règle `conformityError`), pour tous les imports
  (explorateur, dépôt, pièces jointes de la messagerie). Les doublons, eux, ne sont refusés que par le dépôt.
- Les formats (PDF, PNG, XML) et les limites ne s'appliquent qu'au dépôt : l'import de l'explorateur et les pièces
  jointes de la messagerie acceptent d'autres formats (le serveur vérifie seulement leur conformité).
- Doublons : seul le dépôt de la barre d'application les signale (pas l'import de l'explorateur), et seulement parmi
  les fichiers que le compte voit (l'espace privé n'est comparé que pour l'adhérent). Web Crypto n'existe que sur
  HTTPS ou localhost : ailleurs, la vérification est ignorée sans erreur.
- Découpe : `pdf-lib` côté serveur (`splitPdf`, plan vérifié par `parsePlan` de `@casier/preview/domain/split`),
  `pdfjs-dist` ≥ 6.2.108 dans le navigateur, via `@casier/preview` (les versions précédentes ont une faille
  d'exécution de code, GHSA-hq66-cqwq-w95j). Un PDF protégé ou abîmé ne peut pas être découpé.
- Viewer : ce qui dépend d'un `Item`, d'un droit ou de l'API reste ici (`ui/viewer/`) ; ce qui est générique va dans
  `@casier/preview`, qui n'importe jamais cet écran (ADR 0008).
