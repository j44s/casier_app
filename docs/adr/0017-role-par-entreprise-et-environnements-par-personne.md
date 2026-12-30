# 0017. Un rôle par entreprise, des environnements par personne

- Statut : Acceptée
- Date : 2026-12-14

## Contexte

Une même personne peut être adhérente de son entreprise, invitée dans une autre et collaboratrice du cabinet, et
n'avoir un compte que sur certains environnements (production, recette…). Jusqu'ici, un compte avait un seul rôle
et tous les environnements étaient proposés à tout le monde.

## Décision

- Un compte (`DemoAccount`, `packages/core/src/demo-accounts.ts`) a des `memberships` (`{ company, role }`) et des
  `environments`. La première entreprise sert par défaut.
- **Le rôle actif est celui de l'entreprise sélectionnée** : `activeCompanyId(compte, choisie, favorite)` (choisie si la
  personne en fait partie, sinon la favorite, sinon la première) et `activeRole`. Une seule règle pour le navigateur et
  le serveur.
- Navigateur (`@casier/account`) : `useCurrentAccount()` renvoie le compte avec `role` et `companyId` actifs, et
  `profile.role` est ce rôle ; les écrans continuent de lire le rôle comme avant. Le sélecteur d'entreprises ne
  propose que les entreprises de la personne, avec son rôle dans chacune. Changer pour une entreprise où l'écran
  ouvert n'est plus permis ramène d'abord à l'accueil.
- Serveur : le cookie `casier-company` (`COMPANY_COOKIE`) suit l'entreprise active ; `app/src/proxy.ts` et l'API
  (`currentViewer` des documents) en déduisent le rôle avec `activeRole`.
- Connexion : identifiant → environnement → rôle → mot de passe. `GET /api/login-options?identifiant=…` (publique)
  renvoie les environnements et les rôles de la personne ; pour un identifiant inconnu, tous les environnements et
  aucun rôle. Un seul environnement : l'étape est sautée ; un seul rôle : pas d'étape rôle. La session s'ouvre sur une
  entreprise du rôle choisi (`companyForRole`, la favorite si possible) ; ensuite, changer d'entreprise change le
  rôle. Un environnement ou un rôle hors de ceux du compte est refusé comme un mauvais mot de passe.

## Conséquences

- Une personne a autant de « vues » que de rôles, sans changer de compte ; les droits (ADR 0004) s'appliquent au
  rôle actif, plafonds compris.
- Les permissions personnalisées (Administration) restent par personne, pas par entreprise ; l'administration
  affiche le rôle principal (le plus large). Les rendre par entreprise demandera de les ranger par `company_id`.
- Le rôle est choisi avant le mot de passe : un compte à plusieurs rôles se reconnaît (et ses rôles se lisent) à
  partir de son seul identifiant. Un identifiant inconnu se comporte comme un compte à un seul rôle, ce qui protège
  les autres comptes. Pour une vraie application, limiter le débit de `login-options` ou passer le choix après le
  mot de passe.
- Le cookie d'entreprise n'est ni signé ni vérifié (maquette) ; une vraie session porterait l'entreprise active et
  vérifierait l'appartenance côté serveur.

## Alternatives écartées

- Un rôle par environnement : ne couvre pas « adhérent ici, invité là » dans le même environnement.
- Cumuler les droits de tous les rôles : un invité d'une entreprise verrait les outils du cabinet partout.
- Choisir le rôle après le mot de passe : plus discret, mais l'ordre voulu est de tout choisir avant de s'authentifier.
