# Casier

Application de stockage de fichiers (type Dropbox) : dossiers, import par glisser-déposer, aperçu.

**Stack** : Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · shadcn/ui (Base UI) · TanStack Query · TanStack Form

## Démarrer

Installation pas à pas (outils à installer, liens, données de démonstration) : [INSTALLATION.md](INSTALLATION.md).

```bash
npm install                                  # à la racine : installe tous les workspaces
cp app/.env.example app/.env.local # facultatif
npm run dev                                  # http://localhost:3000
```

Production : `npm run build && npm start`.

L'outillage du monorepo est [Vite+](https://viteplus.dev) (installé localement avec `npm install`) : tâches des
workspaces (`vp run`), formatage (`npm run fmt`, `npm run fmt:check`) et lint (`npm run lint`). Next.js reste le
serveur et le constructeur de l'application, npm le gestionnaire de paquets ; voir
[ADR 0015](docs/adr/0015-outillage-vite-plus.md).

Scripts utilitaires, tous dans `scripts/` à la racine :

| Commande             | Script                  | Effet                                                                                                                                                                                                   |
| -------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run seed`       | `scripts/seed-demo.mjs` | Remplit le casier (`app/storage`) avec la démonstration ; refuse si le casier n'est pas vide                                                                                                            |
| `npm run seed:reset` | `scripts/seed-demo.mjs` | **Efface tout** (fichiers, corbeille, journal) et recrée la démonstration : factures, tickets de caisse, scans de plusieurs pages à découper, fichiers divers, espace privé, 3 documents déjà qualifiés |
| `npm run deps:sync`  | `scripts/sync-deps.mjs` | Injecte les versions partagées dans les workspaces (voir « Dépendances communes »)                                                                                                                      |
| `npm run deps:check` | `scripts/sync-deps.mjs` | Vérifie les versions sans rien modifier                                                                                                                                                                 |

Les commandes de développement, de build et de vérification des types passent par `vp run` (`npm run typecheck`
vérifie tous les packages, dans l'ordre des dépendances, avec cache dans `node_modules/.vite`).

## Organisation (monorepo)

Workspaces npm, orchestrés par Vite+ (`vp run`). **Un package par écran** (`features/*`), qui regroupe tout ce qui lui est
propre : la page, ses composants, ses appels réseau, ses données de démonstration et, pour les documents, le code
serveur.

```
app/                      @casier/web → l'app Next.js : routes (pages et /api), mise en page, coque (barre latérale, menus)
features/
  accueil/                @casier/accueil             → accueil (grille de blocs) et son réglage, /reglages-accueil (ADR 0018)
  articles/               @casier/articles            → base article (/articles) : prix HT, TVA, unité, actif (réutilisé par le facturier)
  actualites/             @casier/actualites          → actualités du cabinet (store, carte, données)
  gestion-actualites/     @casier/gestion-actualites  → édition des actualités, ciblage NAF
  administration/         @casier/administration      → entreprises, collaborateurs, contacts
  assistance/             @casier/assistance          → réglages et fenêtres d'assistance / support
  tiers/                  @casier/tiers               → référentiel unique clients & fournisseurs (API /api/tiers, ADR 0019)
  devis/                  @casier/devis               → module des ventes : devis par état (en cours, accepté, expiré…)
  factures/               @casier/factures            → module des ventes : factures de vente et avoirs, encaissement
  facturier/              @casier/facturier           → module : générateur commun des devis, factures et avoirs (ADR 0014)
  banque/                 @casier/banque              → comptes bancaires (Bridge simulé), transactions, paiement des factures
  tableau-de-bord/        @casier/tableau-de-bord     → autres services : indicateurs et graphiques animés
  demarches/              @casier/demarches           → autres services : portails administratifs (ameli, URSSAF…)
  documents/              @casier/documents           → explorateur, espaces, corbeille, client API, serveur
  donnees-personnelles/   @casier/donnees-personnelles → RGPD : export ZIP de ses données, droit à l'oubli
  informations/           @casier/informations        → informations légales : mentions, CGU, données, cookies, certifications
  journal-caisse/         @casier/journal-caisse      → journal de caisse (Z de caisse) : calendrier, saisie, paramétrage
  email/                  @casier/email               → e-mails : boîte (entreprise), règles de tri et réglages (utilisateur)
  messagerie/             @casier/messagerie          → messagerie instantanée avec le cabinet, pièces jointes
  notifications/          @casier/notifications       → liste, filtres, préférences
  parametres-entreprise/  @casier/parametres-entreprise → fiche entreprise, collecte, propriétaires et invités
  profil/                 @casier/profil              → mon profil, entreprise favorite
  suivi-ouvertures/       @casier/suivi-ouvertures    → dossiers, collectes d'adhésion, invitations
  login/                  @casier/login               → connexion
  session-loader/         @casier/session-loader      → écrans de transition de connexion / déconnexion
  trousseau/              @casier/trousseau           → mots de passe protégés par un code de sécurité
  ventes/                 @casier/ventes              → ventes : assemble devis, factures et clients en onglets (ADR 0001)
packages/
  ui/                     @casier/ui      → design system : shadcn, cn(), thème Tailwind, briques génériques
                                            (DataTable, TabSlider, PageStack, filtres, Initials…)
  account/                @casier/account → compte connecté et profil (store navigateur), avatar
  preview/                @casier/preview → aperçu plein écran d'un fichier (la base du viewer, panneau latéral
                                            fourni par l'écran) et découpe d'un PDF (pdf.js), en couches (ADR 0008)
  core/                   @casier/core    → partagé sans React ni Node : rôles, comptes de démo, session,
                                            entreprises, environnements, dates, montants, IBAN, validation,
                                            générateurs de démo
  tsconfig/               @casier/tsconfig → configurations TypeScript partagées
```

**Dans un package d'écran**, une clean architecture (ADR 0001), vérifiée par `npm run arch:check` :

| Dossier               | Contenu                                                     | Peut importer          | Import depuis ailleurs                |
| --------------------- | ----------------------------------------------------------- | ---------------------- | ------------------------------------- |
| `src/domain/`         | types, constantes, règles pures (ni React ni navigateur)    | `@casier/core`         | `@casier/<écran>/domain/<nom>`        |
| `src/infrastructure/` | stores (`@casier/core/store`), client HTTP, données de démo | domain                 | jamais                                |
| `src/application/`    | hooks React = cas d'usage                                   | domain, infrastructure | `@casier/<écran>/application/<nom>`   |
| `src/ui/`             | composants                                                  | domain, application    | `@casier/<écran>/ui/<nom>`            |
| `src/server/`         | code serveur uniquement (`server-only`)                     | domain, infrastructure | `@casier/<écran>/server/routes/<nom>` |
| `src/page.tsx`        | l'écran (export par défaut)                                 | tout                   | `@casier/<écran>/page`                |

Chaque écran a un `README.md` (parcours, données et clés localStorage, droits, **migration vers une vraie API**) et un
`CLAUDE.md` pour Claude Code. Les décisions d'architecture sont dans [`docs/adr/`](docs/adr/README.md), les gestes
courants dans les skills de `.claude/skills/` (`/nouvel-ecran`, `/store`, `/migration-api`, `/verifier`…).

**Persistance** (ADR 0003) : la maquette enregistre ses données dans le navigateur à travers une seule interface,
`Store<T>` (`@casier/core/store`, lue par `useStore` de `@casier/ui/hooks/use-store`). Brancher une vraie API ne
change que `infrastructure/` et `application/` de l'écran ; `domain/` et `ui/` restent tels quels.

**Les fichiers de `app/src/app` sont minces** : une page importe l'écran de son package (`/profil` → `@casier/profil/page`), une route `/api` réexporte ses handlers (`/api/trash` → `@casier/documents/server/routes/trash`). Seule la config de segment (`export const dynamic`) reste dans le fichier de route, car Next.js doit la lire telle quelle.

**Dépendances** (sans cycle) : `core` et `ui` en bas, puis `account` et `preview`, puis les écrans, puis l'app. Une brique de `packages/` n'importe jamais un écran (vérifié par `npm run arch:check`, qui contrôle aussi les couches de `packages/preview`). Un écran peut s'appuyer sur un autre (l'accueil sur les widgets de `documents`, `factures`, `livrables`, `achats`, `banque`, `ventes`, `actualites`, `nouveautes` et `informations`, générés par `npm run widgets`, la gestion des actualités sur `actualites`) ; ce qui sert à plusieurs écrans descend dans `ui` (affichage) ou `core` (logique).

- Imports dans un package : chemins relatifs ; vers un autre package : son nom (`@casier/ui/components/button`, `@casier/core/roles`…). Dans l'app, `@/…` désigne `app/src`.
- Les packages sont en TypeScript source (pas d'étape de build) : Next.js les compile directement.
- Tailwind : le thème vient de `packages/ui` ; `app/src/app/globals.css` déclare en `@source` les dossiers `features/`, `packages/account`, `packages/core` et `packages/preview` pour générer leurs classes (à compléter pour tout nouveau paquet avec des composants).
- Nouvel écran : skill `/nouvel-ecran` (paquet sur le modèle de `features/email`, route, service, navigation, dépendance de `app`, puis `npm install`).
- Ajouter une dépendance propre à un package : `npm install <paquet> -w @casier/documents` (ou le package concerné).

### Dépendances communes

Le `package.json` de la racine est la source unique des versions partagées :

- **`devDependencies`** : outils utilisés par tous les workspaces (TypeScript, types React, `@casier/tsconfig`,
  Vite+). Installés une seule fois à la racine et visibles de tous les workspaces, ils ne sont pas
  redéclarés dans les workspaces.
- **`catalog`** : version unique de chaque bibliothèque utilisée par plusieurs workspaces (`react`, `next`, `lucide-react`, `sonner`…). Chaque workspace déclare toujours ce qu'il utilise, mais la version est **injectée** depuis le catalog par `scripts/sync-deps.mjs`. npm n'a pas de catalog natif (contrairement à pnpm ou Bun) : ce script en tient lieu.
- Les packages internes (`@casier/*`) sont référencés en `"*"`.

| Commande             | Effet                                                                                          |
| -------------------- | ---------------------------------------------------------------------------------------------- |
| `npm run deps:sync`  | Injecte les versions du catalog dans les workspaces et retire les outils fournis par la racine |
| `npm run deps:check` | Ne modifie rien ; échoue en cas d'écart (lancé aussi par `npm run typecheck`)                  |
| `npm run arch:check` | Vérifie les couches de chaque écran (lancé aussi par `npm run typecheck`)                      |
| `npm run deadcode`   | Liste les exports et fichiers inutilisés                                                       |
| `npm run screenshot` | Capture une page avec une session de démo (`-- <url> <png> [largeur] [hauteur] [sombre]`)      |

Pour changer une version partagée : la modifier dans `catalog`, puis `npm run deps:sync && npm install`. Si une bibliothèque se retrouve utilisée par plusieurs workspaces, `deps:check` demande de l'ajouter au catalog.

## Configuration

| Variable        | Défaut                        | Rôle                                           |
| --------------- | ----------------------------- | ---------------------------------------------- |
| `STORAGE_DIR`   | `./storage` (relatif à `app`) | Dossier où sont rangés les fichiers et l'index |
| `MAX_UPLOAD_MB` | `200`                         | Taille maximale d'un fichier importé           |

Sur disque :

```
app/storage/
  index.json      ← métadonnées de tous les éléments
  journal.json    ← historique de la corbeille
  files/<uuid>    ← contenu de chaque fichier
```

Les écritures dans `index.json` sont sérialisées et atomiques (fichier temporaire puis renommage).

## Comptes de démonstration

Il n'y a pas de vraie authentification : l'écran `/login` vérifie l'identifiant et le mot de passe parmi ces sept comptes, puis garde le compte connecté dans le navigateur (`localStorage`). On peut saisir l'adresse e-mail **ou** l'identifiant court (sans tenir compte des majuscules).

| Rôle                      | Adresse e-mail                | Identifiant | Mot de passe     | Personne        |
| ------------------------- | ----------------------------- | ----------- | ---------------- | --------------- |
| Collaborateur             | `camille.lefevre@example.com` | `COLLAB`    | `Collab2026`     | Camille Lefèvre |
| Adhérent                  | `julien.marchand@example.com` | `ADHERE`    | `Adherent2026`   | Julien Marchand |
| Invité                    | `sophie.garnier@example.com`  | `INVITE`    | `Invite2026`     | Sophie Garnier  |
| Multi-rôles               | `lucas.bernard@example.com`   | `MULTIR`    | `Multi2026`      | Lucas Bernard   |
| Multi-env.                | `emma.petit@example.com`      | `MULENV`    | `Multienv2026`   | Emma Petit      |
| Multi-env. et multi-rôles | `chloe.robert@example.com`    | `MULTI2`    | `Complet2026`    | Chloé Robert    |
| Mainteneur                | `maxime.leroux@example.com`   | `MAINTE`    | `Mainteneur2026` | Maxime Leroux   |

- **Environnements** : l'étape 2 ne propose que ceux de la personne (`GET /api/login-options`) et est sautée s'il n'y en a
  qu'un. Collaborateur, Adhérent et Invité : développement seulement (étape sautée) ; Multi-env. : production,
  préproduction et recette ; Multi-rôles : production seulement ; Multi-env. et multi-rôles : production, recette et développement.
- **Mainteneur** : rôle qui a tous les droits, sans plafond : outils du cabinet, services réservés à un autre rôle
  (Comptes bancaires) et espace privé des fichiers (`isMaintainer`, `@casier/core/roles`). Le compte Mainteneur l'a
  dans toutes les entreprises et tous les environnements.
- **Rôle par entreprise** : une personne a un rôle dans chaque entreprise dont elle fait partie (`memberships`), et le
  rôle actif est celui de l'entreprise sélectionnée dans la barre latérale (ADR 0017). Collaborateur, Adhérent et
  Invité ont le même rôle partout ; **Multi-rôles** est adhérent d'Atelier Morel, collaborateur du Cabinet Leroy et
  invité de Boulangerie Durand et Studio Lumen : avant le mot de passe, une étape demande le rôle de la session.
  **Multi-env.** est adhérente de Garage du Centre et Transports Vasseur (un seul rôle : pas d'étape rôle).
  **Multi-env. et multi-rôles** est adhérente de Studio Lumen, collaboratrice du Cabinet Leroy et invitée de Garage du
  Centre et Transports Vasseur : la connexion demande l'environnement, puis le rôle.
- Sans session (jamais connecté, « Se déconnecter », session expirée), tout écran renvoie à `/login` et l'API répond 401 : le serveur le vérifie avec le cookie `casier-session` (`app/src/proxy.ts`), le navigateur avec la session enregistrée (`AppShell`). Le compte **Collaborateur** ne sert plus que de valeur par défaut au rendu serveur.
- Chaque compte garde son propre profil (photo, coordonnées, entreprise favorite…). Le rôle vient du compte (rôle dans l'entreprise active) et ne se modifie pas depuis « Mon profil ».
- Le changement de mot de passe dans « Mon profil » est simulé : les mots de passe ci-dessus restent valables.
- Les comptes sont définis dans `packages/core/src/demo-accounts.ts`.

**Code du trousseau** (écran « Trousseau » de l'espace Utilisateur) : `482913`, le même pour tous les comptes. Si un compte l'a changé via « J'ai oublié ou bloqué mon code », c'est ce nouveau code qui compte ; refaire ce parcours pour en choisir un autre. Le code de départ est défini par `DEMO_CODE` dans `features/trousseau/src/lib/security.ts`.

### Ce que voit chaque rôle

| Écran (espace utilisateur)                    | Collaborateur | Adhérent | Invité |
| --------------------------------------------- | :-----------: | :------: | :----: |
| Mon profil, Notifications, Assistance         |       ✓       |    ✓     |   —    |
| Actualités du cabinet (`/gestion-actualites`) |       ✓       |    —     |   —    |
| Administration (`/administration`)            |       ✓       |    —     |   —    |
| Suivi des ouvertures (`/suivi-ouvertures`)    |       ✓       |    —     |   —    |

**Invité** : seulement l'**accueil** et les **fichiers partagés, en lecture** (parcourir, ouvrir, télécharger,
rechercher), sans espace utilisateur. Le menu de l'avatar n'a ni « Paramètres » ni « Assistance », la cloche des
notifications disparaît, et une adresse de l'espace utilisateur affiche « Paramètres non disponibles ». Sur l'accueil,
il ne voit que les fichiers non vus, les documents à classer, les nouveautés et le message de sécurité. Une adresse
de l'espace utilisateur le renvoie à l'accueil (voir « Adresses protégées » plus bas). Ce périmètre
(`ROLE_SCOPES` dans `packages/core/src/services.ts`) est un plafond : l'administration ne peut rien lui accorder de
plus, et le serveur des fichiers refuse ses créations, modifications et suppressions.

Pour les adhérents et les invités, ces trois entrées disparaissent de la navigation, et l'adresse saisie directement renvoie à l'accueil.

### Adresses protégées

Chaque écran a sa règle dans **`packages/core/src/routes.ts`** (espace, service requis ; un service `staffOnly`
réserve l'écran au cabinet). Une adresse interdite, même tapée à la main, **renvoie à l'accueil** avec le message
« Accès non autorisé » :

- **côté serveur**, avant tout affichage (`app/src/proxy.ts`), selon le rôle du cookie de session : rien de
  l'écran n'est envoyé ;
- **côté navigateur** (`app-shell.tsx`), pour les services retirés à une personne dans l'administration (droits que
  le serveur de la maquette ne connaît pas).

La barre latérale lit la même table : une entrée n'apparaît que si l'adresse s'ouvre. **Tout nouvel écran doit avoir
sa ligne dans `routes.ts`** (sinon il est refusé à tous). Limite de la maquette : le cookie n'est ni signé ni vérifié ;
avec une vraie authentification, `proxy.ts` lira la session vérifiée et ses permissions.

### Services et droits d'accès

Chaque fonctionnalité est un **service** (`packages/core/src/services.ts`) : Fichiers, Dépôt, Recherche, Messagerie, Actualités, E-mails, Trousseau, Assistance, et les outils du cabinet (messagerie de toutes les entreprises, gestion des actualités, administration, suivi des ouvertures).

Les droits sont des **permissions façon Laravel** :

| Permission       | Donne                                                                               |
| ---------------- | ----------------------------------------------------------------------------------- |
| `documents.read` | une action d'un service : `read`, `create`, `update` ou `delete` (selon le service) |
| `documents.*`    | toutes les actions du service                                                       |
| `*`              | tous les droits                                                                     |

- **Par défaut** : `*` pour un collaborateur ; `service.*` pour chaque service qu'un adhérent ou un invité peut recevoir. Les outils du cabinet (`staffOnly`) ne peuvent être accordés qu'aux collaborateurs, même avec `*` ; à l'inverse, un service avec `roles` (Comptes bancaires : adhérent) n'est accordé qu'à ces rôles.
- **Accès à un service** = son action principale (la lecture, ou sa seule action, ex. `depot.create`). Sans elle, le service est masqué (navigation, boutons, blocs de l'accueil, notifications et préférences de notification) et son adresse renvoie à l'accueil.
- **Actions appliquées** : Fichiers (`create` : nouveau dossier / import, `update` : renommer / déplacer, `delete` : corbeille) ; Messagerie et messagerie du cabinet (`create` : écrire, sinon « Lecture seule ») ; E-mails (`create` : écrire / répondre, `update` : classer et réglages, `delete` : supprimer). Les autres actions sont déclarées pour la suite.
- **Administration › Utilisateurs** : un collaborateur règle les droits de chacun (interrupteur par service, puces Lecture / Création / Modification / Suppression, `*` par service, « Tous les droits ») et voit les permissions obtenues. « Droits du rôle » revient aux droits par défaut. Les trois comptes de démonstration sont en tête de liste : leurs droits s'appliquent dès qu'on se connecte avec. On ne peut pas modifier son propre accès à l'administration.
- **Vérification dans le code** : `const { can } = useServices()` (`packages/account/src/lib/access-store.ts`), puis `can("messagerie")` (accès) ou `can("documents", "delete")` (action).
- **Notifications** : chaque type dépend d'un service (`EVENT_SERVICE` dans `features/notifications/src/lib/notifications.ts`).
- « Mon profil » liste les accès du compte et ses permissions (section « Mes accès »).
- Les droits sont enregistrés dans le navigateur (`localStorage`, clé `casier.access`) : contrôle visuel de maquette, sans protection côté serveur.

### Documents partagés et documents privés

« Fichiers » (`/documents`) a deux espaces, chacun avec sa **propre arborescence complète** : ses dossiers racine client / fournisseur / banque, son « Documents à classer », ses sous-dossiers.

- **Documents partagés** : visibles par tous les comptes (cabinet, adhérent, invités).
- **Documents privés** : réservés à l'**adhérent**. Lui seul voit les onglets « Documents partagés / Documents privés » en haut de l'écran ; les collaborateurs et les invités ne voient que l'espace partagé et ne savent pas qu'un espace privé existe.
- On ne déplace pas un élément d'un espace à l'autre (le serveur le refuse). L'adresse de la racine privée est `/documents?espace=prive` ; un dossier porte son espace.

La règle est appliquée par le serveur (`features/documents/src/server/storage.ts`) : chaque élément privé porte `space: "private"`, et la liste, l'aperçu, le téléchargement, l'import, le déplacement et la suppression tiennent compte du compte connecté, lu dans le cookie `casier-session` posé à la connexion. Les éléments privés ne sont donc jamais envoyés aux autres rôles, mais ce cookie n'étant ni signé ni vérifié (maquette), ce n'est pas une vraie protection.

### Corbeille

« Supprimer » ne détruit plus rien : l'élément (avec tout son contenu pour un dossier) part dans la **corbeille** de son espace, sans confirmation. Le message propose **Annuler** pendant quelques secondes.

- **Accès** : bouton « Corbeille » à droite de la barre d'outils de « Fichiers » (avec le nombre d'éléments). On peut aussi **glisser des éléments dessus** pour les supprimer. Adresse : `/documents?corbeille=1` (`&espace=prive` pour celle des documents privés).
- **Une corbeille par espace** : celle des documents privés n'est visible que par l'adhérent.
- **Écran** : éléments groupés par date de suppression, avec l'emplacement d'origine, qui a supprimé et quand, un compte à rebours avant l'effacement (orange à 7 jours, rouge à 3), une recherche, la sélection multiple, l'aperçu des fichiers. Une alerte signale ce qui sera effacé dans les 3 jours.
- **Conservation** : **30 jours**, puis effacement définitif automatique (fichiers compris). « Supprimer définitivement » et « Vider la corbeille » le font tout de suite, après confirmation.
- **Restauration** : à sa place d'origine si le dossier existe encore ; sinon le chemin d'origine est **recréé** (dossiers du même nom) ; en dernier recours dans « Documents à classer ». Un nom déjà pris devient « nom (2) ». Le message indique où l'élément est revenu, avec un bouton « Afficher ».
- **Historique** : le bouton « Historique » de la corbeille ouvre un panneau latéral avec le journal de l'espace : mises à la corbeille, restaurations (et où l'élément est revenu), suppressions définitives, « corbeille vidée » (regroupé, détail dépliable) et effacements automatiques. Les compteurs (Supprimés / Restaurés / Effacés) servent de filtres ; recherche par nom, chemin ou personne ; « Restaurer » directement depuis le journal pour ce qui est encore dans la corbeille. Journal enregistré dans `app/storage/journal.json` (1 000 derniers événements).

| Rôle          | Mettre à la corbeille                | Restaurer                              | Supprimer définitivement |
| ------------- | ------------------------------------ | -------------------------------------- | ------------------------ |
| Collaborateur | ✓                                    | ✓                                      | ✓                        |
| Adhérent      | ✓ (dont ses documents privés)        | ✓                                      | ✓                        |
| Invité        | seulement ce qu'il a lui-même déposé | seulement ce qu'il a lui-même supprimé | —                        |

Le stockage marque l'élément supprimé (`trashedAt`, `trashedBy`, `trashedFrom`) ; son contenu reste rattaché et disparaît de la vue avec lui. Les éléments importés ou créés gardent leur auteur (`createdBy`) ; ceux d'avant cette version n'en ont pas, un invité ne peut donc pas les supprimer.

### Connexion et déconnexion

Entre la connexion et l'accueil, puis entre la déconnexion et l'écran de connexion, un écran de transition plein écran (`features/session-loader`) affiche une séquence de messages qui se valident un à un, avec une barre de progression :

- **Connexion** : « Vérification de vos accès » (ouvre la session), « Chargement de votre profil », « Chargement de vos dossiers » (précharge réellement les documents du compte), une étape selon le rôle (espace privé pour l'adhérent, outils du cabinet pour le collaborateur), « Synchronisation des notifications », « Préparation du tableau de bord » (précharge l'accueil), puis « Tout est prêt » et l'accueil.
- **Déconnexion** : « Enregistrement de vos préférences », « Nettoyage des données en cache » (vide réellement le cache), « Fermeture de la session », « Sécurisation de votre espace », puis « Vous êtes déconnecté » et l'écran de connexion.

Les étapes sont déclarées dans `sign-in-loader.tsx` et `sign-out-loader.tsx` (un message, une durée minimale, éventuellement un travail réel que la séquence attend). Avec « réduire les animations » activé dans le système, la séquence est accélérée.

### Trousseau

Espace « Utilisateur » › Trousseau (`features/trousseau`) : les mots de passe de l'entreprise (impôts, Urssaf, banque…), partageables avec les propriétaires du coffre et avec le cabinet.

- **Code de sécurité à 6 chiffres** : `482913` au départ pour tous les comptes (voir « Comptes de démonstration »), demandé à chaque ouverture. Un nouveau code peut être choisi via « J'ai oublié ou bloqué mon code » (les codes trop simples comme 123456, 111111 ou 121212 sont refusés). Saisie case par case avec avance automatique, collage d'un code complet, affichage masqué ou en clair ; un anneau se remplit à chaque chiffre. 3 erreurs bloquent le code.
- **Session de 15 minutes** : une notification le rappelle à l'ouverture ; un compte à rebours dans l'en-tête montre le temps restant (relancé par toute activité, orange dans la dernière minute) ; passé ce délai, le trousseau se verrouille et l'écran du code l'indique. Bouton « Verrouiller » pour le faire tout de suite.
- **Code oublié ou bloqué** : parcours en 3 étapes : code d'identification « envoyé par e-mail » (affiché dans une notification en démonstration, valable 10 minutes, renvoi possible après 30 s), choix du nouveau code, puis ouverture du trousseau.
- **Contenu** : score de santé et cartes Faibles / Réutilisés / Partagés avec le cabinet (qui filtrent le tableau), recherche, filtre de partage, tri, pagination. Copie de l'identifiant ou du mot de passe au survol d'une ligne.
- **Panneaux latéraux** : fiche (mot de passe affiché à la demande, force, alertes « faible » ou « réutilisé », accès), formulaire d'ajout et de modification (compteurs de caractères, générateur de mot de passe, jauge de force, partage). Suppression confirmée, annulable depuis la notification.

Maquette : trousseau, code et session sont enregistrés dans le navigateur, par compte. Du code on ne garde qu'une empreinte SHA-256, mais les mots de passe sont stockés en clair : un vrai coffre les chiffrerait avec une clé dérivée du code. Toutes les données sont fictives.

## Écrans

| Route                 | Contenu                                                                          |
| --------------------- | -------------------------------------------------------------------------------- |
| `/login`              | Connexion en 3 étapes avec les comptes de démonstration ci-dessus                |
| `/`                   | Accueil : statistiques du casier, fichiers récents, actualités                   |
| `/documents`          | Gestionnaire de fichiers (dossiers, import, aperçu…)                             |
| `/trousseau`          | Mots de passe de l'entreprise, protégés par un code de sécurité                  |
| `/actualites`         | Toutes les actualités du cabinet                                                 |
| `/profil`             | Mon profil (modifiable) · onglet « Entreprise favorite »                         |
| `/notifications`      | Mes notifications · onglet « Préférences »                                       |
| `/assistance`         | Paramètres d'assistance                                                          |
| `/gestion-actualites` | Gestion des actualités du cabinet — collaborateurs                               |
| `/administration`     | Entreprises, collaborateurs et contacts — collaborateurs                         |
| `/suivi-ouvertures`   | Suivi des dossiers, collectes d'adhésion, envoi des invitations — collaborateurs |

Toutes les routes sauf `/login` partagent la navigation latérale (`app/src/app/(app)/layout.tsx` + `app/src/components/shell/app-sidebar.tsx`). Les données de ces écrans sont fictives (maquette) : selon l'écran, elles sont enregistrées dans le navigateur ou gardées en mémoire le temps de la visite.

## Fonctionnalités

- Import de plusieurs fichiers (bouton ou glisser-déposer n'importe où), avec barre de progression
- Dossiers et sous-dossiers, fil d'Ariane, navigation dans l'URL (`?dossier=…`) : le bouton « retour » fonctionne
- Déplacement par glisser-déposer sur un dossier ou un élément du fil d'Ariane, ou via « Déplacer… »
- Aperçu : images, vidéo et audio (lecture progressive via `Range`), PDF, texte / JSON / CSV / Markdown ; navigation ← →
- Renommer, déplacer, supprimer (vers la corbeille, restaurable 30 jours)
- Recherche dans tout le casier (insensible aux accents), tri par nom / date / taille, vue grille ou liste
- Noms en double gérés automatiquement : `rapport.pdf` → `rapport (2).pdf`
- Mode sombre automatique selon le système

## Où est utilisé quoi

| Bibliothèque       | Utilisation                                                                                                                                       |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| **TanStack Query** | `features/documents/src/hooks/use-items.ts` — chargement, cache, mutations optimistes                                                             |
| **TanStack Form**  | `features/documents/src/components/name-dialog.tsx` (nouveau dossier / renommer) et `move-dialog.tsx`, avec validation                            |
| **shadcn/ui**      | `packages/ui/src/components/*` — Button, Card, Avatar, Checkbox, Dialog, AlertDialog, DropdownMenu, Select, Table, ToggleGroup, Progress, Sonner… |

Les composants shadcn utilisent [Base UI](https://base-ui.com) (`@base-ui/react`), style `base-vega`. Pour en ajouter : `npx shadcn@latest add <composant>` depuis `app` ou `packages/ui` (les deux `components.json` sont configurés pour écrire dans `packages/ui`). Vérifiez ensuite que `cn` est bien importé depuis `@casier/ui/lib/utils` : la CLI écrit parfois `from "cn"`.

## API

| Méthode  | Route                         | Rôle                                          |
| -------- | ----------------------------- | --------------------------------------------- |
| `GET`    | `/api/items`                  | Liste de tous les éléments                    |
| `POST`   | `/api/items`                  | Créer un dossier `{ name, parentId }`         |
| `PATCH`  | `/api/items/:id`              | `{ name?, parentId? }`                        |
| `DELETE` | `/api/items/:id`              | Mise à la corbeille (avec le contenu)         |
| `GET`    | `/api/trash?space=…`          | Contenu de la corbeille d'un espace           |
| `DELETE` | `/api/trash?space=…`          | Vider la corbeille d'un espace                |
| `GET`    | `/api/trash/history?space=…`  | Historique de la corbeille d'un espace        |
| `POST`   | `/api/trash/:id/restore`      | Restaurer un élément                          |
| `DELETE` | `/api/trash/:id`              | Suppression définitive d'un élément           |
| `POST`   | `/api/upload`                 | Multipart : `file`, `parentId`                |
| `GET`    | `/api/files/:id[?download=1]` | Contenu du fichier (aperçu ou téléchargement) |

Les fichiers servis en aperçu reçoivent `X-Content-Type-Options: nosniff` et une CSP `sandbox` ; les types qui pourraient exécuter du code (HTML, SVG…) sont toujours servis en téléchargement.

## À savoir avant une mise en ligne

Il n'y a **pas d'authentification** : toute personne qui accède au serveur voit et modifie tous les fichiers. L'écran `/login` n'est qu'une maquette : les comptes de démonstration sont écrits en clair dans le code et la « session » n'est qu'une valeur dans le navigateur, sans aucune vérification côté serveur. Avant d'exposer l'app sur Internet, ajoutez une vraie connexion (par ex. Auth.js / NextAuth), protégez les routes `/`, `/documents`, `/profil` et vérifiez l'utilisateur dans chaque route API.

Le stockage sur disque suppose une seule instance du serveur avec un disque persistant (VPS, Docker avec volume…). Les plateformes serverless (Vercel, Netlify) n'ont pas de disque persistant : il faudrait alors remplacer `features/documents/src/server/storage.ts` par S3, R2 ou Supabase Storage. Le reste de l'app ne change pas.
