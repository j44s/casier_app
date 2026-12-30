# @casier/tiers — Tiers (clients et fournisseurs)

Module partagé (sans page, ADR 0001 et 0019) : **référentiel unique** des clients et fournisseurs de l'entreprise,
avec **rôles cumulables** (`client`, `fournisseur`). Persisté sur disque via une vraie API HTTP (`/api/tiers`,
`/api/tiers/[id]`, `STORAGE_DIR/tiers.json`), sur le modèle de `@casier/documents` (ADR 0003).

## Parcours

- **Création / modification** (`ui/tier-sheets.tsx`, `TierFormSheet`, `EditSheet`) : choix du genre (entreprise française, étrangère,
  particulier, association, administration), rôles cumulables (Client / Fournisseur), recherche dans l'annuaire
  simulé (`domain/directory.ts`) pour les entreprises françaises, validation pure partagée avec le serveur.

## Structure

```
src/
  domain/
    tier.ts                Tier, TierRole, TierKind, normalizeTier, validateTier, sanitizeTier, formatSiret
    directory.ts           TIER_DIRECTORY (annuaire Sirene simulé — données de référence métier)
  infrastructure/
    tiers-api.ts           client HTTP (`tiersApi`)
    demo-data.ts           tiers de démonstration (clients `cli-*`, fournisseurs `frn-*`, dont un double rôle)
  application/
    use-tiers.ts           useTiers(role?) : TanStack Query (`tiersKey`), add, update, remove, restore
  ui/
    tier-sheets.tsx        formulaire de création / modification (`TierFormSheet`)
  server/
    storage.ts             `STORAGE_DIR/tiers.json`, écritures sérialisées, auto-initialisation démo
    viewer.ts              compte, entreprise et rôle actifs (cookies de session)
    http.ts                errorResponse
    routes/tiers.ts        GET, POST /api/tiers
    routes/tier.ts         GET, PATCH, DELETE /api/tiers/[id]
  i18n/                    fr.json, en.json ; messages.ts généré
```

## API

| Route                   | Handler           | Client (`tiersApi`)                                      |
| ----------------------- | ----------------- | -------------------------------------------------------- |
| `GET /api/tiers`        | `routes/tiers.ts` | `list`                                                   |
| `POST /api/tiers`       | `routes/tiers.ts` | `create` (accepte `id` pour restaurer après suppression) |
| `GET /api/tiers/:id`    | `routes/tier.ts`  | —                                                        |
| `PATCH /api/tiers/:id`  | `routes/tier.ts`  | `update`                                                 |
| `DELETE /api/tiers/:id` | `routes/tier.ts`  | `remove`                                                 |

Les données sont rangées par entreprise (`tiers.json` : `Record<companyId, Tier[]>`), déterminée par le cookie
d'entreprise (`currentViewer().companyId`).

## Droits

Aucun service propre : l'écran appelant vérifie ses droits (`ventes` pour les clients, `achats` pour les fournisseurs).

- Côté serveur, les écritures vérifient `hasPermission(viewer.role, null, service, action)` (`ventes` pour les clients,
  `achats` pour les fournisseurs ; au moins un des rôles modifiés).

## Utilisé ailleurs

- `features/devis`, `features/factures` : `useTiers("client")`.
- `features/facturier` : `useTiers("client")`, `TierFormSheet`, type `Tier`.
- `features/documents` : `useTiers`, `TierFormSheet` (qualification d'une facture, lien par `tierId` sur le dossier).
- `app/src/app/api/tiers/**` : réexportent `server/routes/*`.

## Migration

L'API existe déjà ; brancher un vrai backend revient à remplacer `server/storage.ts` (base de données), `server/viewer.ts`
(session réelle) et `domain/directory.ts` (annuaire Sirene/INSEE). `ui/`, `application/` et `domain/tier.ts` ne bougent pas.

## Points d'attention

- `useTiers.add` / `update` / `remove` / `restore` sont **asynchrones** (TanStack Query mutations).
- Un tiers peut porter les deux rôles (`["client", "fournisseur"]`) : il apparaît alors dans les deux écrans et dans
  les deux sélecteurs de qualification de Documents.
- Supprimer un tiers ne touche ni aux devis/factures ni aux dossiers de Documents déjà liés.
