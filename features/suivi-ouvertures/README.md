# @casier/suivi-ouvertures — Suivi des ouvertures

Écran des collaborateurs du cabinet (`/suivi-ouvertures`) pour suivre l'ouverture du coffre-fort des entreprises
clientes : propriétaires invités et actifs, pièces des collectes d'adhésion, invitations à envoyer. **Maquette** :
données fictives, modifications gardées en mémoire le temps de la visite.

## Parcours

Trois onglets (ancre `#collectes`, `#invitations` ; pastille du nombre d'éléments à traiter sur chaque onglet) :

- **Suivi des dossiers** (`ui/dossiers-panel.tsx`) : tableau triable et filtrable par état d'ouverture (sans
  propriétaire, à inviter, invitation envoyée, ouvert en partie, ouvert). Panneau d'un dossier : frise des étapes,
  propriétaires (inviter, relancer, ajouter un propriétaire), historique.
- **Collectes d'adhésion** (`ui/collections-panel.tsx`) : pièces à valider ou manquantes par entreprise ; valider ou
  refuser une pièce, relancer, approuver l'adhésion quand toutes les pièces sont validées.
- **Envoi des invitations** (`ui/invitations-panel.tsx`) : filtre par état et par date, sélection multiple et envoi
  groupé, correction d'une adresse en erreur, suppression.

## Structure

```
src/
  domain/
    openings.ts          Dossier, Owner, Collection, Invitation ; états (STAGES, dossierStage,
                         INVITATION_STATUSES), pièces (PIECE_KINDS), compteurs (toReview, missing, piecesDone,
                         canApprove), formatDay(jour, langue) ; identifiants seulement, pas de texte
  infrastructure/
    demo-data.ts         DOSSIERS (74), COLLECTIONS (19), INVITATIONS (14) : graines et date de référence fixes
  application/
    use-openings.ts      useOpenings() : les trois listes et leurs setters (état en mémoire)
  i18n/                  fr.json, en.json : textes de l'écran (états, pièces, erreurs d'adresse, toasts…)
  ui/                    dossiers-panel, collections-panel, invitations-panel, shared (Steps, SheetSection,
                         useFormatDay) ; pastilles d'état : StatusBadge de @casier/ui (ton dans STAGES…)
  page.tsx               onglets (route /suivi-ouvertures)
```

## Données et persistance

Aucune clé localStorage : les listes viennent de `infrastructure/demo-data.ts` et les modifications sont perdues au
rechargement. Les données sont générées avec une graine et une date de référence fixes (10 décembre 2026) : rendu
identique côté serveur et navigateur.

## Droits

Service `suivi-ouvertures` (`packages/core/src/services.ts`, réservé aux collaborateurs) : `read`, `create`
(inviter), `update` (valider, relancer), `delete` (supprimer).

## Utilisé ailleurs

Nulle part : seule la route `app/src/app/(app)/suivi-ouvertures/page.tsx` importe `page`.

## Migration vers une vraie API

Dans `infrastructure/` et `application/` seulement (ADR 0003, skill `/migration-api`) :

1. Créer un client HTTP : `GET /ouvertures/dossiers`, `/collectes`, `/invitations`, renvoyant les types de
   `domain/openings.ts`.
2. Dans `use-openings.ts`, remplacer les `useState` par des `useQuery`, et les setters passés aux panneaux par des
   actions explicites (`inviteOwner`, `addOwner`, `validatePiece`, `refusePiece`, `remind`, `approve`,
   `sendInvitations`, `fixRecipientEmail`, `deleteInvitation`) en `useMutation`. Les panneaux appellent aujourd'hui
   `onChange(liste modifiée)` : c'est le point à adapter dans `ui/`.
3. L'envoi réel des invitations et des relances (e-mails) se fait côté serveur.
4. Supprimer `infrastructure/demo-data.ts`.

## Points d'attention

- `dossierStage` déduit l'état du dossier de ses propriétaires : ne pas stocker l'état à part.
- Dates au format `AAAA-MM-JJ` (chaîne vide si absente), affichées par `useFormatDay()` dans la langue du profil.
- Libellés des états, pièces (`PieceKind`) et erreurs d'adresse (`RecipientError`) : dans `src/i18n/`, pas dans le
  domaine.
- Une adhésion n'est approuvable que si toutes les pièces sont validées (`canApprove`).
