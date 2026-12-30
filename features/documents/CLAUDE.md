@README.md

## Règles pour cet écran

- Modèle cible (ADR 0003) : `ui/` appelle les hooks TanStack Query de `application/`, jamais `documentsApi`
  directement ; toute nouvelle route a son handler dans `server/routes/`, sa méthode dans
  `infrastructure/documents-api.ts` et son hook dans `application/`.
- `domain/` est importé aussi par `server/storage.ts` : il doit rester pur (ni React, ni `window`, ni Node).
- Les règles d'accès (espace privé, invités) sont appliquées par le serveur : ne pas se contenter de masquer un
  bouton.
- Après une mutation, mettre à jour ou invalider `itemsKey` et les clés `["trash", …]` (le journal en dépend).
- Ne pas déplacer `server/routes/*` sans mettre à jour les `route.ts` de `app/src/app/api/`.
- Vérifier : `npm run typecheck` depuis la racine (types + `scripts/check-architecture.mjs`).
