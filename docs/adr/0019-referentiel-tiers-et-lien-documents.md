# 0019. Référentiel unique des tiers et lien par identifiant avec Documents

- Statut : Acceptée
- Date : 2026-12-21

## Contexte

Les clients (`@casier/clients`), les fournisseurs (`features/achats/src/domain/supplier.ts`) et les sous-dossiers
`Clients/` et `Fournisseurs/` de `@casier/documents` représentent les mêmes acteurs économiques, mais sous trois
modèles déconnectés :

- `Client` et `Supplier` dupliquent l'essentiel de leurs champs, règles de validation, filtres et formulaires.
- Les dossiers `Clients/*` et `Fournisseurs/*` de Documents sont de simples libellés en texte libre : qualifier une
  facture ne crée ni ne relie aucune fiche métier.
- Les données de démonstration divergent entre les trois modules.

De plus, une même entreprise peut être à la fois client et fournisseur.

## Décision

- Un paquet dédié **`@casier/tiers`** (`features/tiers`) porte le référentiel unique des tiers de l'entreprise :
  - Un modèle `Tier` unique avec des **rôles cumulables** (`roles: ("client" | "fournisseur")[]`), un genre
    (`entreprise-francaise`, `entreprise-etrangere`, `particulier`, `association`, `administration`), et les champs
    communs et spécifiques (SIRET, identifiant d'adressage, TVA, IBAN, numéros client et fournisseur, moyens et
    conditions de règlement).
  - Un répertoire de référence simulé (`domain/directory.ts`, données métier pures).
  - Une **API HTTP persistée sur disque** (`STORAGE_DIR/tiers.json`, routes `/api/tiers` et `/api/tiers/[id]`,
    client `infrastructure/tiers-api.ts`, hooks TanStack Query `application/use-tiers.ts`), sur le modèle de
    `@casier/documents` (ADR 0003). Le stockage s'initialise avec les données de démonstration si le fichier est
    absent.
  - Des composants réutilisables (`TiersTab`, `TierDetailSheet`, `TierFormSheet`) paramétrés par `role` et `rights`.
    Les écrans **Ventes** (`#clients`, service `ventes`) et **Achats** (`#fournisseurs`, service `achats`) lisent les
    droits et les passent au module.
- `@casier/clients` est supprimé ; `@casier/devis`, `@casier/factures`, `@casier/facturier` et `@casier/achats`
  consomment `@casier/tiers`.
- Dans **`@casier/documents`**, les fiches métier restent séparées de l'arborescence de fichiers :
  - Un dossier tiers (sous-dossier direct de `Clients/` ou `Fournisseurs/`) porte un champ optionnel `tierId?: string`.
  - Dans la qualification d'une facture (`qualification-panel.tsx`), l'utilisateur choisit un **tiers** depuis
    `@casier/tiers` (ou en crée un vrai). Si aucun dossier lié n'existe encore dans l'espace du fichier, le dossier
    `Clients/<nom>` ou `Fournisseurs/<nom>` est créé **à la demande** avec `tierId`.
  - Renommer un dossier ou la fiche du tiers ne casse pas le lien ; les anciens dossiers sans `tierId` restent valides.

## Conséquences

- **Gains** : source de vérité unique entre Ventes, Achats et Documents ; suppression de la duplication entre
  `Client` et `Supplier` ; gestion native des tiers à double rôle ; persistance API alignée sur l'architecture cible
  (ADR 0003) ; possibilité d'exposer plus tard un écran `/tiers` sans réécrire la couche métier.
- **Coûts** : les appels de création/modification de tiers deviennent asynchrones (TanStack Query) ; tant que les
  deux modules écrivent chacun leur fichier JSON, `@casier/documents` ne peut pas importer `server/storage.ts` de
  `@casier/tiers` (règle ADR 0001) et valide `tierId` côté format/appartenance de dossier plutôt que par jointure
  base de données.

## Alternatives écartées

- Utiliser les dossiers de Documents comme référentiel client/fournisseur : trop pauvre (ni SIRET, ni TVA, ni IBAN, ni
  conditions de règlement) et couple fortement la gestion commerciale au coffre-fort.
- Garder `Client` et `Supplier` séparés en reliant seulement Documents : conserve la duplication de code et ne gère
  pas les tiers à double rôle.
- Laisser `@casier/tiers` en `localStorage` : empêche la cohérence serveur avec `/api/items` et les futurs échanges
  API.
