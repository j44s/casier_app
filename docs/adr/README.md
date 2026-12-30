# Décisions d'architecture (ADR)

Une ADR (_Architecture Decision Record_) note une décision qui structure le code : le contexte, ce qui a été choisi, ce
que l'on y gagne et ce que l'on y perd. Une ADR par sujet : quand une décision évolue, on met à jour l'ADR de son
sujet (en datant le changement) plutôt que d'en empiler une nouvelle. Les numéros manquants sont ceux des anciennes
ADR regroupées le 2026-12-15 ; ils ne sont pas réutilisés.

| N°                                                                 | Décision                                                                          | Statut   |
| ------------------------------------------------------------------ | --------------------------------------------------------------------------------- | -------- |
| [0001](0001-structure-du-code.md)                                  | Structure du code : monorepo, paquet par écran ou module, couches, routes minces  | Acceptée |
| [0003](0003-persistance-derriere-un-store.md)                      | Persistance derrière l'interface `Store` (localStorage → API)                     | Acceptée |
| [0004](0004-droits-par-service.md)                                 | Droits par service et par action                                                  | Acceptée |
| [0005](0005-design-system-shadcn-base-ui.md)                       | Design system shadcn sur Base UI, Tailwind v4                                     | Acceptée |
| [0007](0007-documentation-pour-humains-et-claude.md)               | README, CLAUDE.md et skills par écran                                             | Acceptée |
| [0008](0008-viewer-de-documents.md)                                | Viewer de documents : @casier/preview, qualification, panneau, journal            | Acceptée |
| [0009](0009-internationalisation.md)                               | Internationalisation : i18next, un fichier JSON par paquet                        | Acceptée |
| [0012](0012-comptes-bancaires-et-paiements.md)                     | Comptes bancaires et paiement des factures (Bridge simulé)                        | Acceptée |
| [0014](0014-facturier-et-conditions-par-document.md)               | Un générateur commun (facturier), des conditions par type de document             | Acceptée |
| [0015](0015-outillage-vite-plus.md)                                | Vite+ pour tout l'outillage (tâches, lint, formatage), Next.js pour l'application | Acceptée |
| [0017](0017-role-par-entreprise-et-environnements-par-personne.md) | Un rôle par entreprise, des environnements par personne                           | Acceptée |
| [0018](0018-accueil-widgets-et-disposition.md)                     | Accueil : widgets dans leurs paquets, registre généré, disposition libre          | Acceptée |
| [0019](0019-referentiel-tiers-et-lien-documents.md)                | Référentiel unique des tiers (`/api/tiers`) et lien `tierId` avec Documents       | Acceptée |

Nouvelle décision sur un sujet qui n'a pas encore d'ADR : copier [`template.md`](template.md) en
`00XX-titre-court.md` (numéro suivant le plus grand), puis l'ajouter à ce tableau (le skill `/adr` le fait).
