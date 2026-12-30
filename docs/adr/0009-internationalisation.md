# 0009. Internationalisation : i18next, un fichier JSON par paquet

- Statut : Acceptée
- Date : 2026-12-11 (complétée le 2026-12-30)

## Contexte

L'interface est écrite en français, en dur dans les composants (environ 1 800 textes). Le profil a un réglage de
langue, mais seul le français existe. Il faut proposer l'anglais sans casser l'architecture : un monorepo où chaque
écran est un paquet (ADR 0001), et un socle `@casier/core` sans React (ADR 0001). Les textes communs (boutons, dates,
rôles, services…) ne doivent être écrits qu'une fois. Les textes d'un écran doivent rester dans son paquet. Les
fichiers de traduction doivent pouvoir passer entre les mains d'un traducteur ou d'une plateforme de traduction, donc
être en JSON plutôt qu'en code.

## Décision

**Bibliothèque** : [i18next](https://www.i18next.com) et [react-i18next](https://react.i18next.com). Deux langues :
`fr` (la source) et `en` (`LOCALES` dans `@casier/core/i18n`). Une instance unique, créée dans
`packages/core/src/i18n.ts` et chargée sans attente (`initAsync: false`). Elle sert aussi bien au navigateur qu'au
serveur.

**Un espace de noms par paquet**, dans un dossier `i18n/` qui contient `fr.json` et `en.json` :

| Dossier                      | Espace de noms | Contenu                                                                                                                                                                        |
| ---------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `packages/core/src/i18n/`    | `common`       | Textes communs : actions, états, dates, rôles, services, permissions, environnements, mot de passe, validation, composants de `@casier/ui` (tableaux, filtres, barre latérale) |
| `app/src/i18n/`              | `shell`        | Cadre de l'application : navigation, barre d'application, menu du compte, choix de l'entreprise                                                                                |
| `features/<écran>/src/i18n/` | `<écran>`      | Textes propres à l'écran (ex. `profil`)                                                                                                                                        |

Format des fichiers JSON (syntaxe i18next) :

```json
{
  "security": { "title": "Sécurité", "changedSince": "Modifié {{since}}" },
  "favorite": { "files_one": "{{count}} fichier", "files_other": "{{count}} fichiers" },
  "twoFactor": { "keepCodes_app": "… votre application.", "keepCodes_sms": "… votre téléphone." }
}
```

- Variables : `{{nom}}`. Pluriels : `clé_one` / `clé_other` avec `{{count}}`, selon les règles de la langue
  (`Intl.PluralRules` : en français, 0 et 1 sont au singulier). Variantes : `clé_<contexte>`, appelées avec
  `{ context }`.
- Seulement des textes et des groupes : pas de listes. Pour une liste, on écrit un groupe et on garde l'ordre dans le
  code (`PERKS = ["opened", "first", "star"]`).

**Script** `scripts/i18n.mjs` (`npm run i18n`, et `npm run i18n:check` dans `npm run typecheck`) :

1. Il vérifie que `en.json` a exactement les clés de `fr.json` et, pour chaque clé, les mêmes variables.
2. Il génère dans chaque dossier un `messages.ts` : l'espace de noms, ses textes, et leur type littéral déclaré à
   i18next (`ResourceNamespaceMap`). Une clé inconnue ou une variable oubliée ne compile donc pas.
3. Il génère `app/src/i18n/registry.ts`, qui regroupe en un seul fichier tous les espaces de noms des écrans et
   les ajoute à l'instance. Ce registre est importé par `app/src/app/providers.tsx`.
4. Il ajoute l'export `"./i18n/*"` au `package.json` d'un écran qui n'en a pas.

On ne modifie jamais un fichier généré : on modifie le JSON, puis on lance `npm run i18n`.

**Côté React** (`@casier/ui/hooks/use-i18n`) :

- `LocaleProvider` reçoit la langue du profil (`profile.language`, `@casier/account`). L'application le place dans
  `providers.tsx`. Il met aussi à jour `<html lang>`.
- `useTranslation` est celui de react-i18next, branché sur l'instance de `@casier/core` et sur la langue du profil.
  Le premier rendu est donc déjà dans la bonne langue. Il garde la même signature et le même typage :

```tsx
const { t } = useTranslation(["profil", "common"]);
t("security.title");
t("favorite.files", { count: company.documents });
t("common:actions.save");
```

- `useLocale()` donne la langue pour les formats (`formatRelative(iso, now, locale)`, `intlLocale(locale)`).

**Hors de React** : `translator(locale)` (espace `common`). Les fonctions de `@casier/core` qui produisent du texte
(`formatRelative`, `dateGroup`, `formatSince`, `roleLabel`) prennent une `locale`, qui vaut `fr` par défaut tant que
tous les écrans ne sont pas traduits. `formatList` et `formatNumber` s'appuient sur `Intl`.

**Règles** :

- Plus de texte en dur dans un écran traduit : tout passe par `t(…)`.
- Le domaine ne renvoie pas de texte, il renvoie des identifiants (`CompletionStep`, `ActiveSession.lastActiveAt`).
  L'interface les traduit.
- La couche `i18n/` d'un écran est vérifiée par `scripts/check-architecture.mjs` : pure, sans React ni autre couche,
  importable par toutes.

## Conséquences

- Les JSON sont standard : un traducteur ou une plateforme (Crowdin, Lokalise…) les lit sans connaître le code.
- La forme reste vérifiée à la compilation : clés, espaces de noms et variables sont typés par les `messages.ts`
  générés, et le script refuse une traduction incomplète.
- Chaque écran garde ses textes : le supprimer supprime ses traductions, et il ne touche pas aux autres.
- Pluriels, contextes et formats de date et de nombre suivent les règles de chaque langue (`Intl`).
- Deux dépendances de plus : `i18next` (dans `@casier/core`) et `react-i18next` (dans `@casier/ui`).
- Les `messages.ts` générés dupliquent le français sous forme de type : il faut relancer `npm run i18n` après chaque
  modification d'un JSON. `npm run typecheck` le signale si on l'oublie.
- La langue vient du profil, enregistré dans le navigateur. Le serveur rend donc la page en français, puis le
  navigateur l'affiche dans la langue du profil. Une vraie authentification enverra la langue au serveur (cookie ou
  session), et le premier rendu sera directement dans la bonne langue.
- Sans session (écran de connexion), la langue est celle du dernier compte connecté, gardée à la déconnexion
  (`casier.locale`, `packages/account/src/lib/profile-store.ts`), sinon le français.
- Migration progressive, terminée le 2026-12-12 : tous les écrans sont traduits. Les fonctions de `@casier/core`
  gardent le français par défaut. Restent en français les données (démonstration, réglages enregistrés, valeurs de
  référence comme les formes juridiques ou la nomenclature NAF).
- Reste à faire : les messages d'erreur du serveur (API des fichiers) sont encore en français.

## Alternatives écartées

- **Catalogues TypeScript maison** (`defineMessages(fr, en)`, messages sous forme de fonctions) : cette version a été
  écrite puis remplacée. Le typage était aussi fort, mais les textes n'étaient pas en JSON, la syntaxe n'était pas
  standard et il aurait fallu maintenir l'outil nous-mêmes.
- **react-intl (FormatJS, messages ICU)** : solide, mais la syntaxe ICU est plus lourde à écrire et à faire relire.
  De plus, il n'y a pas d'équivalent aussi simple aux espaces de noms par paquet ni au typage généré.
- **next-intl** : lié à Next.js et au routage par langue (`/fr/…`, `/en/…`). Ici, la langue est un réglage du compte,
  pas une adresse, et les écrans doivent pouvoir sortir de Next.
- **Un seul fichier JSON pour toute l'application** : chaque écran y écrirait ses textes, et les traductions ne
  suivraient pas le découpage en paquets (ADR 0001).

## Complément (2026-12-30) — Maintenance des traductions à chaque modification

À chaque création ou modification d'un écran ou d'un module :

- **Ajout ou mise à jour** : écrire chaque nouveau texte dans `fr.json` et `en.json` (jamais en dur dans le JSX),
  avec les mêmes clés et variables `{{…}}`, puis régénérer les fichiers typés avec `npm run i18n` (ne jamais éditer
  `messages.ts` ni `registry.ts` à la main).
- **Nettoyage des clés obsolètes** : dès qu'un texte, un titre, une description, un onglet ou un bloc est supprimé,
  rechercher les usages de ses clés hors de `i18n/` et supprimer des deux fichiers (`fr.json` et `en.json`) toute clé
  qui n'est plus utilisée, puis relancer `npm run i18n`.
- **Vérification** : `npm run i18n:check` (lancé par `npm run typecheck`) valide la parité `fr / en`, les variables
  et la fraîcheur des fichiers générés ; la compilation TypeScript vérifie ensuite qu'aucune clé supprimée ne reste
  référencée dans le code.
