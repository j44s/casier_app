# @casier/trousseau — Trousseau

Mots de passe de l'entreprise (impôts, Urssaf, banque…), dans l'espace utilisateur (`/trousseau`), protégés par un
code de sécurité à 6 chiffres et partageables avec les propriétaires du coffre et avec le cabinet. **Maquette** :
tout est enregistré dans le navigateur, par compte, et les mots de passe y sont **en clair**.

## Parcours

- **Code de sécurité** (`ui/vault-gate.tsx` → `ui/unlock-screen.tsx`) : chaque compte démarre avec le code de
  démonstration `482913` (`DEMO_CODE`, `infrastructure/security-repository.ts`). 3 erreurs de suite bloquent le code.
- **Code oublié ou bloqué** (`ui/code-reset.tsx`, `ui/code-setup.tsx`) : code d'identification « envoyé par e-mail »
  (affiché dans une notification), choix d'un nouveau code (refus des codes trop simples), puis ouverture.
- **Session** : 15 minutes sans activité reverrouillent le trousseau (compte à rebours dans l'en-tête, orange dans la
  dernière minute, notification si le verrouillage arrive en arrière-plan). Bouton « Verrouiller ».
- **Liste** (`ui/vault-table.tsx`) : score de santé et cartes qui filtrent le tableau (faibles, réutilisés, partagés
  avec le cabinet…), recherche, filtre « Partage », copie de l'identifiant et du mot de passe, ouverture du site.
- **Fiche** (`ui/entry-sheet.tsx`, `ui/entry-form.tsx`) : consultation, ajout, modification (générateur, force,
  compteurs), suppression avec « Annuler » dans la notification.

## Structure

```
src/
  domain/
    entry.ts                 VaultEntry, EntryDraft, LIMITS ; createEntry, updateEntry, restoreEntry
    password.ts              force (strengthOf, isWeak), generatePassword, reusedIds, domainOf, hrefOf, isValidUrl
    security.ts              CODE_LENGTH, MAX_ATTEMPTS, SESSION_MINUTES ; weakCodeReason, CODE_RULES, maskEmail
  infrastructure/
    vault-repository.ts      entriesOf(compte) : store des entrées
    security-repository.ts   empreinte du code (saveCode, checkCode), attemptsOf, sessionOf (sessionStorage)
    demo-data.ts             trousseau de démonstration (seedEntries)
  application/
    use-vault.ts             useVault(compte) : entrées + add / update / remove (avec annulation)
    use-vault-security.ts    useVaultSecurity(compte) : état, setCode, verify, touch, lock, refresh
  ui/                        vault-gate, unlock-screen, code-reset, code-setup, pin-input, vault-table, entry-sheet,
                             entry-form, vault-parts (avatar, copie, jauge de force)
  i18n/                      textes de l'écran (fr.json, en.json ; messages.ts généré par `npm run i18n`)
  page.tsx                   route /trousseau
```

Le domaine ne renvoie pas de texte : force d'un mot de passe (`StrengthLevel`) et raison de refus d'un code
(`WeakCodeReason`) sont des identifiants, traduits dans `ui/` (ADR 0009).

## Données et persistance

| Donnée             | Clé                                  | Stockage       | Format                          |
| ------------------ | ------------------------------------ | -------------- | ------------------------------- |
| Entrées            | `casier.trousseau.entries.<compte>`  | localStorage   | JSON (`VaultEntry[]`)           |
| Empreinte du code  | `casier.trousseau.code.<compte>`     | localStorage   | SHA-256 en hexadécimal **brut** |
| Essais manqués     | `casier.trousseau.attempts.<compte>` | localStorage   | nombre                          |
| Session (activité) | `casier.trousseau.session.<compte>`  | sessionStorage | horodatage (ms)                 |

- Les entrées valent `null` côté serveur (squelette de chargement) ; au premier accès, le trousseau de démonstration
  est créé et enregistré.
- La raison du verrouillage (`start`, `expired`, `manual`) n'est gardée qu'en mémoire. Fermer l'onglet reverrouille.
- L'empreinte du code n'est pas du JSON : elle est lue et écrite directement (pas de `createLocalStore`) pour rester
  compatible avec les codes déjà choisis. La session vit dans le sessionStorage : adaptateur `Store` fait main.

## Droits

Service `trousseau` (`packages/core/src/services.ts`) : `read` (consulter), `create`, `update`, `delete`. Sans le
service, l'écran est refusé par le shell (`app`, `access-denied`).

## Utilisé ailleurs

Nulle part : seule la route `app/src/app/(app)/trousseau/page.tsx` importe `page`. Le trousseau et la clé
`casier.2fa.*` sont exclus de l'export des données personnelles (`features/donnees-personnelles`).

## Migration vers une vraie API

Tout se passe dans `infrastructure/` et `application/` (ADR 0003, skill `/migration-api`) :

1. **Entrées** : `entriesOf` devient un client HTTP (GET / POST / PATCH / DELETE `/api/trousseau`), et `useVault`
   passe à `useQuery` / `useMutation` en gardant le même retour (`entries`, `add`, `update`, `remove`). Les mots de
   passe doivent être **chiffrés côté client** avec une clé dérivée du code (le serveur ne les voit jamais en clair).
2. **Code** : `saveCode` / `checkCode` deviennent des appels serveur (ou la dérivation de clé) ; le compteur d'essais
   (`attemptsOf`) et le blocage doivent être tenus **côté serveur**, sinon on les contourne en vidant le navigateur.
3. **Session** : le délai de 15 minutes peut rester côté client (`sessionOf`), éventuellement doublé d'un jeton court.
4. **Partage** : `shareOwners` / `shareFirm` deviennent des droits côté serveur.
5. Supprimer `infrastructure/demo-data.ts` et `DEMO_CODE` ; le code oublié passe par un vrai e-mail.

## Points d'attention

- Ne pas renommer les clés ni changer le format de l'empreinte : les codes déjà choisis ne seraient plus reconnus
  (retour au code de démonstration) ou les essais remis à zéro.
- `VaultGate` est monté avec `key={account.id}` : changer de compte repart d'un trousseau verrouillé.
- L'activité ne repousse l'expiration qu'au plus toutes les 5 s, et l'état est relu chaque seconde (`refresh`).
- Le README racine cite encore `features/trousseau/src/lib/security.ts` pour `DEMO_CODE` : il est désormais dans
  `infrastructure/security-repository.ts`.
