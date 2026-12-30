# @casier/administration — Administration

Écran des collaborateurs du cabinet (`/administration`) : entreprises clientes, utilisateurs de l'application et
leurs droits d'accès, contacts. **Maquette** : données fictives gardées en mémoire, sauf les droits d'accès, enregistrés
dans le navigateur par `@casier/account` et appliqués aux comptes de démonstration à la connexion.

## Parcours

Trois onglets (ancre `#utilisateurs`, `#contacts` ; nombre d'éléments sur chaque onglet) :

- **Entreprises** (`ui/companies-panel.tsx`) : recherche, filtres (forme juridique, gestion administrative),
  activation de la gestion administrative par entreprise.
- **Utilisateurs** (`ui/collaborators-panel.tsx`) : tableau filtrable par rôle et statut ; panneau latéral commun à
  l'ajout et à la modification (prénom, nom, e-mail à l'ajout seulement ; rôle, dates d'entrée et de sortie, droits
  par service avec `ui/services-access.tsx`), lien de réinitialisation du mot de passe, invitation annulée ou
  renvoyée. Les comptes de démonstration sont en tête ; leur rôle ne se modifie pas. Un compte inactif dont la date de
  sortie est passée se réouvre en un clic (`canReopen`, `domain/admin.ts`). Ajout et réouverture : réservés au
  cabinet (rôle collaborateur ou mainteneur, `isStaff`).
- **Contacts** (`ui/contacts-panel.tsx`) : liste, suppression avec confirmation (impossible pour un contact rattaché à
  un dossier actif).

## Structure

```
src/
  domain/
    admin.ts             AdminCompany, Collaborator, COLLABORATOR_STATUSES (identifiants), Contact ; formatSiret,
                         formatPhone, contactName, nextMatricule, canReopen
    access.ts            AccessDraft, normalizeAccess (droits personnalisés ou ceux du rôle)
  infrastructure/
    demo-data.ts         ADMIN_COMPANIES (57), COLLABORATORS (comptes de démo + 43), CONTACTS (64) : graines fixes
  application/
    use-administration.ts useAdministration() : les trois listes et leurs setters (état en mémoire)
  ui/                    companies-panel, collaborators-panel, services-access, contacts-panel
  i18n/                  fr.json, en.json (espace « administration », ADR 0009) ; messages.ts généré
  page.tsx               onglets (route /administration)
```

## Données et persistance

| Donnée                       | Clé localStorage | Portée                                          |
| ---------------------------- | ---------------- | ----------------------------------------------- |
| Droits d'accès personnalisés | `casier.access`  | navigateur (store de `@casier/account`, par id) |

Entreprises, utilisateurs et contacts ne sont pas enregistrés : modifications perdues au rechargement. Les droits ne
sont enregistrés que s'ils diffèrent de ceux du rôle (`normalizeAccess` renvoie `null` sinon).

## Droits

Service `administration` (`packages/core/src/services.ts`, réservé aux collaborateurs) : `read`, `create`, `update`
(modifier, gérer les droits), `delete`. Un utilisateur ne peut pas retirer son propre accès à l'administration.
Ajouter un utilisateur et réouvrir un compte : vérifiés par le rôle actif (`isStaff`, `@casier/core/roles`), pas par
ce service (tout collaborateur ou mainteneur arrivant sur l'écran peut donc les faire). La section « Droits d'accès »
du panneau d'ajout ou de modification suit la même règle : masquée pour un rôle actif qui n'est pas `isStaff`.

## Utilisé ailleurs

Nulle part : seule la route `app/src/app/(app)/administration/page.tsx` importe `page`. Les droits enregistrés
ici sont lus partout via `useServices()` de `@casier/account`.

## Migration vers une vraie API

Dans `infrastructure/` et `application/` seulement (ADR 0003, skill `/migration-api`) :

1. Client HTTP : `GET /entreprises`, `/utilisateurs`, `/contacts` (paginés côté serveur si les volumes l'exigent),
   renvoyant les types de `domain/admin.ts`.
2. Dans `use-administration.ts`, remplacer les `useState` par des `useQuery`, et les setters passés aux panneaux par
   des actions (`setAdminManagement`, `updateUser`, `cancelInvitation`, `resendInvitation`, `sendPasswordReset`,
   `deleteContact`) en `useMutation`. Les panneaux appellent aujourd'hui `onChange(liste modifiée)` : point à adapter
   dans `ui/`.
3. Droits d'accès : `setGrants` / `useGrants` de `@casier/account` deviennent un `PUT /utilisateurs/:id/droits` ;
   `normalizeAccess` reste valable (à reprendre côté serveur).
4. Supprimer `infrastructure/demo-data.ts` ; les comptes de démonstration n'ont plus de traitement particulier.

## Points d'attention

- Textes dans `src/i18n/` (fr, en). Rôles, services, groupes et actions viennent de l'espace `common` ; les
  descriptions des services et de leurs actions (fiche « Droits d'accès ») sont dans `services.<id>` de cet écran.

- Pour un compte de démonstration, l'id de l'utilisateur est celui du compte : les droits modifiés ici changent ce que
  ce compte voit en se connectant.
- Dates au format `AAAA-MM-JJ` (chaîne vide si absente).
- Les formes juridiques viennent de `@casier/core/mock` (liste différente de celles de la gestion des actualités et
  des paramètres de l'entreprise).
