# @casier/journal-caisse — Journal de caisse (Z de caisse)

Écran `/journal-caisse` (espace entreprise, libellé « Journal de caisse ») : saisie journalière des Z de caisse
par caisse enregistreuse, avec paramétrage des caisses, des catégories de produits et des moyens de paiement.

## Parcours

- **Bienvenue** (`/journal-caisse`, tant que le paramétrage minimal n'est pas finalisé : au moins une caisse valide,
  une catégorie de produit valide, un moyen de paiement **Espèces** valide et un moyen de paiement **Carte bancaire**
  valide) : liste des prérequis à compléter et bouton « Configurer le journal » vers `/journal-caisse/parametres`.
  `/journal-caisse/saisie` renvoie alors vers `/journal-caisse`.
- **Calendrier mensuel** (`/journal-caisse`) : calendrier commun à toutes les caisses (navigation par mois, légende
  d'état **Clôturée** / **En cours** / **À saisir** / **Fermeture / Repos** / **Verrouillée**, total TTC consolidé du
  mois, synthèse compacte par jour avec barre de progression et compteurs clôturées / en cours / à saisir / verrouillées,
  verrouillage séquentiel **par caisse** des jours `J+` tant que la journée `J` de cette caisse n'est pas clôturée ou
  en fermeture, désactivation de tout jour antérieur à la première journée clôturée, interrupteur « Fermeture » par
  jour, accès à la saisie et aux paramètres).
- **Paramètres** (`/journal-caisse/parametres`) : trois onglets :
  - **Caisses** : nom de caisse, code comptable, code journal.
  - **Catégories** : nom, TVA (15 taux), type du bien (`Biens` / `Services`), code comptable, code analytique.
  - **Moyens de paiement** : nom, type (`Espèces`, `Carte bancaire`, `Chèque`, `Virement`, `Autre`), code comptable,
    code journal.
- **Saisie journalière** (`/journal-caisse/saisie?date=AAAA-MM-JJ&caisse=<id>`) :
  - Un onglet par caisse configurée (pastille d'état) et, lorsqu'il y a plusieurs caisses, un onglet
    **Récapitulatif** consolidé de la journée (`ui/day-recap.tsx`).
  - Modale « Fond de caisse initial » si le solde d'ouverture n'a pas encore été validé (préremplie avec le solde réel
    compté de la dernière journée clôturée, non fermable tant que le montant est vide ou à `0,00 €`, avec lien « Retour
    au calendrier »).
  - Interrupteur « Caisse fermée ce jour » et badge d'état.
  - **Ventes** par catégorie (quantité + montant TTC, total TTC en en-tête).
  - **Encaissements** par moyen de paiement (montant + calculatrice d'addition rapide, total TTC en en-tête).
  - **État de la caisse physique** : détail (`Solde d'ouverture` + `Espèces saisies`), **Mouvements d'espèces**
    (onglets Sorties / Entrées, lignes avec note optionnelle), **Récapitulatif des espèces** (`Solde théorique`,
    `Solde réel compté`, compteur de billets et pièces « Compter la caisse », écart de caisse).
  - Barre de validation fixe en bas : alertes des étapes restantes, équilibre `Total Produits / Ventes = Total encaissements`,
    actions « Enregistrer » et « Clôturer la caisse ».

## Structure

```
src/
  page.tsx                              calendrier mensuel (ou bienvenue)
  settings-page.tsx                     /journal-caisse/parametres
  entry-page.tsx                        /journal-caisse/saisie
  domain/cash-journal.ts                types, taux de TVA, mouvements, dénominations EUR, calculs et validations purs
  infrastructure/
    cash-journal-repository.ts          Store par entreprise (`casier.journal-caisse.v1.<companyId>`)
    demo-data.ts                        caisse, catégories, moyens de paiement et saisies d'exemple
  application/use-cash-journal.ts       useCashJournal (paramètres, CRUD caisses/catégories/paiements, saisies, clôture)
  ui/
    calendar-view.tsx                   orchestration du calendrier mensuel (`?mois=YYYY-MM`)
    calendar/                           welcome-view, calendar-header, calendar-day-cell
    settings-view.tsx                   en-tête et onglets des paramètres
    settings/                           registers-tab, registers-read-only-grid, categories-tab, payment-methods-tab, shared
    entry-workspace.tsx                 barre d'onglets par caisse + Récapitulatif
    entry-view.tsx                      orchestration de la saisie journalière (Z de caisse)
    entry/                              locked-entry-view, sales-section, payments-section, physical-cash-section, entry-footer
    day-recap.tsx                       onglet Récapitulatif consolidé multi-caisses
    cash-helpers.tsx                    modale fond de caisse, compteur de billets/pièces, addition rapide
    widgets/                            cash-journal.widget, cash-journal-widget, cash-journal-widget-views
  i18n/                                 fr.json, en.json ; messages.ts généré
```

## Données et persistance

| Donnée                                     | Clé localStorage                       | Portée         |
| ------------------------------------------ | -------------------------------------- | -------------- |
| Paramètres et saisies du journal de caisse | `casier.journal-caisse.v1.<companyId>` | par entreprise |

Tous les montants sont stockés en **centimes** (entiers).

## Droits

Trois services dédiés (`packages/core/src/services.ts`, routes dans `packages/core/src/routes.ts`) :

- **`journal-caisse`** : accès à l'écran (sans lui, la barre latérale masque « Journal de caisse » et `/journal-caisse*`
  renvoie à l'accueil) — `read` (consulter le calendrier), `update` (marquer un jour comme fermeture/repos).
- **`journal-caisse-saisie`** : accès à `/journal-caisse/saisie` (nécessite aussi `journal-caisse`) — `read` (consulter),
  `create` (saisir une nouvelle journée), `update` (modifier, marquer une fermeture, clôturer).
- **`journal-caisse-parametres`** : accès à `/journal-caisse/parametres` (nécessite aussi `journal-caisse`) —
  `read` pour tous les rôles autorisés (les adhérents voient une vue synthèse en lecture seule des caisses), et
  `create`, `update`, `delete` réservés aux collaborateurs du cabinet (`staffActions`).

## Utilisé ailleurs

- Routes `app/src/app/(app)/journal-caisse/{page,parametres/page,saisie/page}.tsx` et entrée « Journal de caisse »
  de la barre latérale.
- Widget d'accueil `cashJournal` (`ui/widgets/cash-journal.widget.tsx`, `ui/widgets/cash-journal-widget.tsx`) affiché
  par `@casier/accueil` (registre généré par `npm run widgets`).

## Migration

Remplacer `infrastructure/cash-journal-repository.ts` par un client HTTP et `useCashJournal` par des hooks TanStack
Query de même signature (skill `/migration-api`) ; `domain/` et `ui/` restent inchangés.
