# Installer Casier sur son ordinateur

Casier est une maquette d'application web (coffre-fort de documents pour entreprises et cabinets comptables). Elle
tourne sur votre ordinateur : pas de serveur à configurer, pas de base de données. Comptez une quinzaine de minutes.

Le dossier reçu contient le code seulement. Les bibliothèques (`node_modules`, environ 600 Mo) et les documents de
démonstration ne sont pas inclus : vous les installez et les créez aux étapes 3 et 5.

## 1. Installer les outils

| Outil                | Version                                 | Où le trouver                                                                                                            |
| -------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| **Node.js**          | 24 LTS conseillée (20.9 au minimum)     | [nodejs.org/fr/download](https://nodejs.org/fr/download) : choisir la version **LTS** et l'installateur de votre système |
| **npm**              | 11 conseillée (fournie avec Node.js 24) | installé avec Node.js                                                                                                    |
| Un navigateur        | récent                                  | [Google Chrome](https://www.google.com/chrome/), [Firefox](https://www.mozilla.org/fr/firefox/new/), Edge ou Safari      |
| Éditeur (facultatif) | pour lire ou modifier le code           | [Visual Studio Code](https://code.visualstudio.com/)                                                                     |

- **macOS** : téléchargez le fichier `.pkg` sur nodejs.org et lancez-le.
- **Windows** : téléchargez le fichier `.msi` sur nodejs.org et lancez-le (laissez les options par défaut).
- **Linux**, ou pour passer facilement d'une version de Node.js à l'autre : [nvm](https://github.com/nvm-sh/nvm)
  (macOS, Linux) ou [nvm-windows](https://github.com/coreybutler/nvm-windows), puis `nvm install 24`.

Toutes les commandes de ce guide se tapent dans un **terminal** :

- macOS : application **Terminal** (Applications › Utilitaires), ou le terminal de Visual Studio Code ;
- Windows : **PowerShell** (menu Démarrer, taper « PowerShell »), ou le terminal de Visual Studio Code.

Vérifiez l'installation (fermez et rouvrez le terminal juste après avoir installé Node.js) :

```bash
node -v   # v24.x.x (au moins v20.9.0)
npm -v    # 11.x.x conseillé
```

Si `npm -v` affiche une version plus ancienne que 11 : `npm install -g npm@11`.

## 2. Décompresser le dossier

Décompressez le fichier `.zip` (double-clic), placez le dossier où vous voulez (par exemple sur le Bureau), puis
ouvrez un terminal **dans ce dossier** :

```bash
cd ~/Desktop/casier-next          # macOS / Linux : adaptez le chemin
cd $HOME\Desktop\casier-next      # Windows (PowerShell)
```

Astuce : tapez `cd ` (avec l'espace) puis glissez le dossier dans la fenêtre du terminal, le chemin s'écrit tout seul.

Le dossier contient notamment `package.json`, `README.md` et les dossiers `app`, `features`, `packages`, `scripts`.

## 3. Installer les dépendances

```bash
npm install
```

Une seule fois, depuis le dossier du projet (sa racine) : quelques minutes, une connexion internet est nécessaire. Des
avertissements (`npm warn`) peuvent s'afficher, ils ne bloquent pas. La commande se termine par un résumé du type
« added … packages ».

Vite+ est installé comme dépendance locale du projet : il n'y a pas de commande globale à installer. Pour modifier le
code, les commandes facultatives `npm run fmt`, `npm run fmt:check` et `npm run lint` sont disponibles à la racine.

## 4. Réglages (facultatif)

Les réglages par défaut conviennent. Pour les modifier, copiez le fichier d'exemple puis éditez la copie :

```bash
cp app/.env.example app/.env.local                     # macOS / Linux
Copy-Item app\.env.example app\.env.local              # Windows (PowerShell)
```

| Variable                         | Défaut                        | Rôle                                                                 |
| -------------------------------- | ----------------------------- | -------------------------------------------------------------------- |
| `STORAGE_DIR`                    | `./storage` (relatif à `app`) | Dossier où sont rangés les fichiers déposés dans le casier           |
| `MAX_UPLOAD_MB`                  | `200`                         | Taille maximale d'un fichier importé, en Mo                          |
| `NEXT_PUBLIC_SESSION_TEST_TOOLS` | absente                       | `true` : boutons de test d'expiration de session (Profil › Sécurité) |

## 5. Créer les documents de démonstration (`seed-demo.mjs`)

Le casier est vide au départ. Le script `scripts/seed-demo.mjs` le remplit avec des documents fictifs :

```bash
npm run seed
```

Il crée, dans `app/storage/` :

- une arborescence de dossiers par entreprise et par banque (Devis, Factures, Contrats, Relevés, Documents à
  classer…) ;
- des **factures et devis en PDF** (numéros, lignes et montants fictifs), des tickets de caisse, des fichiers XML
  (factures électroniques, exports) ;
- des scans de plusieurs pages, pour tester la découpe d'un PDF ;
- un espace privé plus léger, et quelques documents déjà qualifiés.

Il prépare aussi, à la racine, un dossier **`test-import/`** : des fichiers à glisser dans l'écran Fichiers pour tester
chaque cas du dépôt (valides, avertissements, erreurs, doublons, extensions refusées).

La commande affiche à la fin le nombre de dossiers et de fichiers créés. Si elle répond « Le casier contient déjà …
éléments », c'est qu'elle a déjà été lancée. Pour **tout effacer** (fichiers, corbeille, historique) et repartir de la
démonstration :

```bash
npm run seed:reset
```

Pas besoin de relancer l'application après un `seed` : elle relit le casier toute seule.

> Les devis, factures de vente et avoirs de l'écran **Ventes** sont une autre chose : leurs données de démonstration
> sont créées automatiquement dans le navigateur à la première visite, et le générateur de factures enregistre ce que
> vous créez dans ce même navigateur.

## 6. Lancer l'application

```bash
npm run dev
```

Attendez la ligne « Ready », puis ouvrez **[http://localhost:3000](http://localhost:3000)** dans le navigateur. Le
premier affichage de chaque écran prend quelques secondes (compilation), les suivants sont immédiats.

Laissez le terminal ouvert tant que vous utilisez l'application ; pour l'arrêter : **Ctrl + C** dans le terminal.
Les fois suivantes, seule cette étape est nécessaire.

## 7. Se connecter

Il n'y a pas de vrais comptes : trois comptes de démonstration (Collaborateur du cabinet, Adhérent, Invité) donnent
chacun une vue différente de l'application. Leurs identifiants sont dans le `README.md`, section **« Comptes de
démonstration »** (avec le code du Trousseau). L'étape « environnement » de la connexion accepte n'importe quel choix.

## 8. Version optimisée (facultatif)

Plus rapide à l'usage, sans compilation à chaque écran, mais sans prise en compte immédiate des modifications du code :

```bash
npm run build
npm start
```

## En cas de problème

| Symptôme                                                    | Solution                                                                                                                                                   |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `node` ou `npm` « introuvable » / « command not found »     | Fermez et rouvrez le terminal ; sinon réinstallez Node.js (étape 1).                                                                                       |
| Erreur citant une version de Node.js                        | `node -v` doit afficher au moins v20.9.0 : installez la version LTS.                                                                                       |
| `npm install` échoue (réseau, droits)                       | Vérifiez la connexion, puis relancez `npm install` ; ne pas utiliser `sudo`.                                                                               |
| « Port 3000 is in use »                                     | Une autre application occupe le port : fermez-la (ou un ancien `npm run dev` resté ouvert), puis relancez.                                                 |
| « Le casier contient déjà … éléments »                      | Le casier est déjà rempli ; `npm run seed:reset` pour repartir de la démonstration.                                                                        |
| Écran Fichiers vide                                         | Lancez `npm run seed` (étape 5).                                                                                                                           |
| Retrouver les données de départ (profils, ventes, réglages) | Elles sont enregistrées dans le navigateur : videz les données du site `localhost` (réglages du navigateur), ou utilisez une fenêtre de navigation privée. |

## Pour aller plus loin

- `README.md` : fonctionnalités, écrans, comptes et droits, organisation du code.
- `docs/adr/` : décisions d'architecture.
- Chaque écran a son propre `README.md` dans `features/<écran>/`.
