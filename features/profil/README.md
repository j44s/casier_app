# @casier/profil — Mon profil

Profil du compte connecté, dans l'espace utilisateur (`/profil`) : informations personnelles, coordonnées,
préférences, sécurité (mot de passe, sessions, double authentification), complétude du profil, accès accordés, et
choix de l'entreprise favorite (onglet `#entreprise-favorite`). **Maquette** : rien n'est envoyé à un serveur.

## Parcours

- **Bandeau** (`ui/profile-hero.tsx`) : photo (import recadré et réduit à 256 px, 5 Mo maximum ; suppression), nom,
  fonction, e-mail, téléphone.
- **Informations personnelles** et **Coordonnées** (`ui/editable-section.tsx`) : lecture, puis édition sur place
  (validation de l'e-mail et du téléphone ; changer d'e-mail annonce un lien de confirmation simulé).
- **Préférences** (`ui/preferences-section.tsx`) : langue de l'interface (français ou anglais, appliquée aussitôt à
  toute l'application, ADR 0009), récapitulatif mensuel.
- **Sécurité** (`ui/security-section.tsx`) : changement de mot de passe (règles de `@casier/core/password`), sessions
  actives fictives à déconnecter, expiration de la session (temps restant en direct, et deux actions de test :
  « Avertir (60 s) » et « Faire expirer maintenant », via `application/use-session-timeout.ts`).
- **Double authentification** (`ui/two-factor-section.tsx`) : application (QR et clé fictifs) ou SMS ; n'importe quel
  code à 6 chiffres est accepté ; 10 codes de secours, régénérables ; désactivation.
- **Colonne de droite** (`ui/profile-summary.tsx`) : complétude (`profileCompletion`) et compte (rôle actif ; avec
  plusieurs rôles, l'entreprise active et le rôle par entreprise, ADR 0017).
- **Entreprise favorite** (`ui/favorite-company-panel.tsx`) : recherche et choix de l'entreprise ouverte par défaut.
- **Mes accès** (`ui/access-panel.tsx`, onglet `#mes-acces`) : recherche et grille pleine largeur des services du rôle
  avec leurs droits (lecture, création, modification, suppression) en pastilles, accordés ou non ; bouton **Modifier**
  réservé au cabinet (`isStaff`) pour ajuster ses permissions (`administration` reste verrouillé pour soi-même).

## Structure

```
src/
  domain/
    profile.ts                PHOTO_SIZE, isValidPhone, profileCompletion (étapes par identifiant), ActiveSession
    two-factor.ts             TwoFactorState, TwoFactorMethod, generateSecret, generateBackupCodes
  infrastructure/
    two-factor-repository.ts  twoFactorOf(compte) : store 2FA
    demo-data.ts              sessions actives fictives
  application/
    use-two-factor.ts         useTwoFactor() : état 2FA du compte connecté + enable / disable / setBackupCodes
    use-active-sessions.ts    useActiveSessions() : sessions fictives + déconnexion
    use-session-timeout.ts    useSessionTimeout() : temps restant avant expiration + actions de test
  i18n/
    fr.json, en.json          textes de l'écran (espace de noms « profil ») ; messages.ts généré (npm run i18n)
  ui/                         profile-hero, editable-section, preferences-section, security-section,
                              two-factor-section, profile-summary, favorite-company-panel, access-panel,
                              company-badge, section
  page.tsx                    route /profil (onglets « Mon profil » / « Entreprise favorite » / « Mes accès »)
```

## Données et persistance

| Donnée                      | Clé localStorage          | Où                                                  |
| --------------------------- | ------------------------- | --------------------------------------------------- |
| Double authentification     | `casier.2fa.<compte>`     | ce paquet (`infrastructure/`)                       |
| Profil, entreprise favorite | `casier.profile.<compte>` | `@casier/account` (`useProfile`), hors de ce paquet |

- 2FA désactivée = clé absente (`reset`) ; côté serveur, l'état vaut `null`.
- Les sessions actives sont fictives et ne sont pas enregistrées (elles reviennent au rechargement).

## Droits

Aucun service : toute personne connectée accède à son profil. L'onglet « Mes accès » (`ui/access-panel.tsx`) affiche les services du rôle
(`packages/core/src/services.ts`, `isGrantable`) en deux groupes : « Communs à tous », puis « Réservés au rôle … »
(services `staffOnly` ou limités à certains rôles, `isRoleSpecific`), masqué s'il est vide. Dans chaque groupe : accès complet (`*`, `service.*`) d'abord, puis partiel, puis non
accordé, et par ordre alphabétique du nom affiché ; sous chacun, ses droits (`actionsFor`) : pastille verte si accordé,
barrée sinon (`useServices`, `@casier/account`). Un service à une seule action n'affiche pas de pastille ; la
permission technique (`documents.read`…) est en infobulle.

## Utilisé ailleurs

- `app/src/components/shell/space-header.tsx` : `CompanyBadge` (`@casier/profil/ui/company-badge`).
- La clé `casier.2fa.*` est exclue de l'export ZIP de `features/donnees-personnelles` (`isExportable`).

## Migration vers une vraie API

Dans `infrastructure/` et `application/` (ADR 0003, skill `/migration-api`) :

1. **2FA** : `twoFactorOf` devient un client HTTP. L'activation appelle le serveur, qui génère le vrai secret TOTP et
   les codes de secours, et **vérifie** le code saisi (aujourd'hui simulé). `generateSecret` / `generateBackupCodes`
   passent côté serveur ; le client ne reçoit les codes de secours qu'une fois, à l'affichage. `useTwoFactor` garde
   son retour (`state`, `enable`, `disable`, `setBackupCodes`).
2. **Sessions actives** : `useActiveSessions` lit la liste des sessions (`useQuery`) et la déconnexion devient un
   DELETE ; supprimer `infrastructure/demo-data.ts`.
3. **Mot de passe** : `SecuritySection` appelle une mutation (ancien et nouveau mot de passe vérifiés côté serveur).
4. **Profil** : relève de `@casier/account` (`useProfile`), pas de ce paquet.

## Points d'attention

- Les codes de secours 2FA ne sortent jamais de cet écran : ne pas les exposer ailleurs ni les ajouter à l'export.
- « Membre depuis mars 2024 » est une date fixe de la maquette (formatée dans la langue de l'interface).
- Écran pilote de l'internationalisation (ADR 0009) : aucun texte en dur, à reprendre comme modèle.
- L'onglet actif suit les ancres `#entreprise-favorite` et `#mes-acces` (liens directs possibles).
