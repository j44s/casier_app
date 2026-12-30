# @casier/core — logique partagée, sans framework

Code TypeScript pur partagé par tous les paquets : **ni React, ni Next.js, ni Node** (utilisable dans le navigateur,
côté serveur et dans les tests). Tout en bas de la chaîne de dépendances : il n'importe aucun autre paquet `@casier`.
Import : `@casier/core/<fichier>` (`"exports": { "./*": "./src/*.ts" }`).

| Fichier                        | Contenu                                                                                                                                                                                                                                  |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `store.ts`                     | Port de persistance `Store<T>`, `createLocalStore`, `createCookieStore`, `createMemoryStore`, `storeFamily` (ADR 0003)                                                                                                                   |
| `services.ts`                  | Services, actions et permissions `service.action`, `hasPermission`, `Rights` (droits passés à un module, ADR 0001), droits par rôle, périmètre des rôles limités (`ROLE_SCOPES`, `actionsFor`) (ADR 0004)                                |
| `roles.ts`                     | Rôles (`collaborateur`, `adherent`, `invite`), `isStaff`, `hasUserSpace`, `hasHome`, `roleLabel(role, locale)`                                                                                                                           |
| `demo-accounts.ts`             | Comptes de démonstration (maquette, pas d'authentification réelle)                                                                                                                                                                       |
| `session.ts`                   | Nom du cookie et de l'événement de session de démonstration                                                                                                                                                                              |
| `companies.ts`                 | Entreprises (dossiers) de la démonstration, `companyById`                                                                                                                                                                                |
| `environments.ts`              | Environnements (production, recette…), `DEFAULT_ENVIRONMENT` ; celui de la session : `@casier/account`                                                                                                                                   |
| `i18n.ts`                      | i18next (ADR 0009) : `LOCALES`, `Locale`, `isLocale`, `LOCALE_NAMES`, `intlLocale`, instance `i18n`, `addNamespace`, `translator(locale)`, `formatList`, `formatNumber`                                                                  |
| `i18n/fr.json`, `i18n/en.json` | Espace de noms « common » : textes communs à tout le projet (actions, états, dates, rôles, services, permissions, environnements, mot de passe, validation, composants de `@casier/ui`) ; `i18n/messages.ts` est généré (`npm run i18n`) |
| `dates.ts`                     | `localDay`, `today` (jour local, jamais `toISOString().slice(0, 10)`), `addDays`, `formatDay` (« 08/04/2026 »), `formatRelative`, `formatFull`, `dateGroup`, `formatSince` (paramètre `locale`, français par défaut)                     |
| `amount.ts`                    | Montants : `parseAmount`, `formatAmountInput` (« 1234,50 »), centimes, `formatEuros(n, locale, { currency, signed, fractionDigits })` et `formatCents` (affichage), saisie « terminal » (`centsFromTypedDigits`), règles `amountError`   |
| `iban.ts`                      | `normalizeIban`, `isValidIban` (clé mod 97, 27 caractères pour la France), `formatIban` (groupes de quatre), `maskIban` (« FR76 •••• •••• 0189 »)                                                                                        |
| `format.ts`                    | Formatage partagé des champs : `formatSiret` (SIREN 9 / SIRET 14), `formatPhone` (paires de chiffres)                                                                                                                                    |
| `validation.ts`                | Normalisation (`digitsOnly`, `stripWhitespace`) et contrôles (`isValidEmail`, `isFrenchPostalCode`, `isValidPhone`, `isFrenchPhone`, `isSirenOrSiret`, `isFrenchVat`, `isEuVat`, `isNafCode`, `isBic`, `isIsoDate`)                      |
| `bytes.ts`                     | `toHex` (octets → hexadécimal : empreintes, jetons)                                                                                                                                                                                      |
| `password.ts`                  | Règles de mot de passe et message d'erreur                                                                                                                                                                                               |
| `mock.ts`                      | Générateurs de données fictives (aléatoire déterministe `seeded`, graine tirée d'un texte `hashString`, prénoms, métiers…)                                                                                                               |
| `zip.ts`                       | Archive ZIP minimale sans compression (export RGPD)                                                                                                                                                                                      |

## Migration

- `demo-accounts.ts`, `session.ts`, `companies.ts` et `mock.ts` n'existent que pour la maquette : ils disparaissent
  avec une vraie authentification et une vraie API.
- `services.ts`, `roles.ts`, `dates.ts`, `amount.ts`, `iban.ts`, `validation.ts`, `password.ts` et `zip.ts` se réutilisent tels quels, y
  compris côté serveur (vérification des permissions).
- `store.ts` reste utile pour l'état local (préférences d'affichage) ; les données métier passent à TanStack Query.
