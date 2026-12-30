# @casier/account — compte connecté

État du compte connecté, partagé par l'application et tous les écrans. Dépend de `@casier/core` et `@casier/ui`.

| Import                                    | Contenu                                                                                                                                          |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `@casier/account/lib/profile-store`       | `useCurrentAccount()` (avec `role` et `companyId` actifs), `useProfile()` (+ `update`, `reset`), `signIn`, `signOut`, `initialsOf`, `fullNameOf` |
| `@casier/account/lib/access-store`        | `useServices()` → `can(service, action?)`, `services`, `permissions` ; `useGrants`, `setGrants` (administration)                                 |
| `@casier/account/lib/session-expiry`      | `useSessionExpiry()` → `status`, `remaining` ; `touchSession`, `startSessionTimer`, `expireSessionNow` / `Soon` (tests), `SESSION_IDLE_MINUTES`  |
| `@casier/account/lib/session-environment` | `useSessionEnvironment()` : environnement choisi à la connexion ; `setSessionEnvironment` (appelé par `signIn` / `signOut`)                      |
| `@casier/account/lib/current-company`     | `useCurrentCompany()`, `useMyCompanies()` (entreprises et rôles), `pickCompany(id)` : entreprise active, dont dépend le rôle                     |
| `@casier/account/components/user-avatar`  | `UserAvatar`, `ProfileAvatar`                                                                                                                    |

## Données (maquette)

| Donnée                      | Où                                                                                                                                     |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Session                     | `localStorage casier.session` (texte brut) + cookie `casier-session` lu par le serveur                                                 |
| Profil                      | `casier.profile.<accountId>` (JSON) ; le rôle vient du compte : celui de l'entreprise active (ADR 0017)                                |
| Expiration de la session    | `casier.session.expiresAt` (heure en ms, partagée entre onglets) ; démarrée par `signIn`, arrêtée par `signOut`                        |
| Langue sans session         | `casier.locale` : langue du dernier compte connecté, posée par `signOut` / `signIn` ; l'écran de connexion s'affiche dans cette langue |
| Environnement de la session | `casier.session.environment` ; posé par `signIn(compte, environnement)`, remis à la production par `signOut`                           |
| Permissions personnalisées  | `casier.access` (`Store` de `@casier/core/store`)                                                                                      |
| Entreprise ouverte          | en mémoire (`createMemoryStore`), le temps de la visite ; cookie `casier-company` lu par le serveur (rôle actif)                       |

`profile-store.ts` n'utilise pas `createLocalStore` volontairement (format texte, cookie, refus du navigateur à
signaler) : voir le commentaire en tête du fichier.

## Migration

Ce paquet est remplacé par la session de l'authentification réelle : `useCurrentAccount` et `useProfile` lisent
l'utilisateur connecté (TanStack Query), `useServices` lit ses permissions renvoyées par le serveur, `signIn` /
`signOut` deviennent des appels à l'API d'authentification. Garder les mêmes signatures : tous les écrans en dépendent.
