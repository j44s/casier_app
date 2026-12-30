# @casier/donnees-personnelles — Données personnelles

Droits RGPD du compte connecté (`/donnees-personnelles`) : télécharger toutes ses données en ZIP (droit d'accès et
à la portabilité) et demander l'effacement de son compte (droit à l'oubli). **Maquette** : l'archive est construite
dans le navigateur et la demande d'effacement n'est qu'enregistrée.

## Parcours

- **Télécharger mes données** (`ui/export-card.tsx`) : barre de progression par étape, puis téléchargement de
  `casier-mes-donnees-<compte>-<date>.zip`. Contenu : `LISEZMOI.txt`, `compte/compte.json` (sans mot de passe),
  `donnees/*.json` (données `casier.*` du navigateur pour ce compte), `documents/` (arborescence et `index.json`).
- **Droit à l'oubli** (`ui/erasure-card.tsx`) : motif facultatif, confirmation en tapant `SUPPRIMER` ; la demande
  affiche sa date limite de traitement (30 jours) et peut être annulée.

## Structure

```
src/
  domain/
    erasure.ts                ERASURE_DELAY_DAYS, ErasureRequest, erasureDeadline
    export.ts                 ExportProgress (étapes : identifiants), isExportable (clés exclues), safeName
  i18n/                       textes de l'écran et de LISEZMOI.txt, fr.json et en.json (ADR 0009)
  infrastructure/
    erasure-repository.ts     erasureOf(compte) : store de la demande d'effacement
    browser-data.ts           readBrowserData(compte) : données casier.* exportables du localStorage
  application/
    use-erasure-request.ts    useErasureRequest() : demande du compte connecté + submit / cancel
    build-export.ts           buildExport(compte, langue, onProgress) : construit l'archive ZIP (et readmeOf)
  ui/                         export-card, erasure-card
  page.tsx                    route /donnees-personnelles
```

## Données et persistance

| Donnée               | Clé localStorage                | Portée     |
| -------------------- | ------------------------------- | ---------- |
| Demande d'effacement | `casier.legal.erasure.<compte>` | par compte |

- Pas de demande = clé absente (`cancel` l'efface) ; côté serveur, la demande vaut `null`.
- **Exclus de l'export** (`isExportable`) : `casier.session`, `casier.trousseau.*` (mots de passe, code),
  `casier.2fa.*` (codes de secours de la double authentification) et les profils des autres comptes
  (`casier.profile.<autre>`). Les autres clés `casier.*` sont exportées, y compris celles des autres écrans.
- Les documents viennent de l'API des fichiers (`@casier/documents/application/use-items` : `documentsApi`, `fileUrl`).

## Droits

Aucun service : toute personne connectée exerce ses droits sur ses propres données
(`packages/core/src/services.ts` n'a pas d'entrée pour cet écran).

## Utilisé ailleurs

Nulle part : seule la route `app/src/app/(app)/donnees-personnelles/page.tsx` importe `page`.

## Migration vers une vraie API

1. **Export** : le serveur prépare l'archive (tâche de fond, lien de téléchargement par e-mail ou dans l'écran).
   `buildExport` devient une mutation qui lance l'export puis suit sa progression ; `infrastructure/browser-data.ts`
   disparaît (les données sont en base). Garder les exclusions de `isExportable` côté serveur.
2. **Effacement** : `erasureOf` devient un client HTTP (GET / POST / DELETE de la demande) et `useErasureRequest` passe
   à `useQuery` / `useMutation` en gardant `request`, `submit`, `cancel`. Le cabinet traite la demande dans son outil.
3. `domain/` et `ui/` ne changent pas.

## Points d'attention

- Toute nouvelle donnée secrète enregistrée dans le navigateur doit être ajoutée aux exclusions de `isExportable`.
- Un fichier illisible n'interrompt pas l'export : il est listé dans `LISEZMOI.txt` (« Fichiers non récupérés »).
- Deux fichiers au même chemin dans l'archive deviennent « nom (2) ».
- `LISEZMOI.txt` est rédigé dans la langue de l'interface ; les noms de dossiers et de fichiers de l'archive
  (`compte/`, `donnees/`, `documents/`, `prives`/`partages`, `casier-mes-donnees-…zip`) et les clés de `index.json`
  restent fixes, quelle que soit la langue. Le mot de confirmation de l'effacement suit la langue (`SUPPRIMER`,
  `DELETE`).
