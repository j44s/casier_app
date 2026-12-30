@README.md

## Règles pour cet écran

- Clean architecture (docs/adr/0001) : `ui/` passe par `application/` ; règles pures dans `domain/` (pas de React,
  ni de `@casier/account` : `profileCompletion` reçoit les champs utiles).
- Codes de secours 2FA : ne jamais les exporter (clé `casier.2fa.<compte>` exclue de l'export ZIP), ni les
  journaliser ; garder la clé et son format.
- Le profil lui-même appartient à `@casier/account` : le modifier par `useProfile().update`, pas de store ici.
- Désactiver la 2FA efface la clé (`store.reset()`), ne pas écrire `null`.
- Vérifier : `npm run typecheck` depuis la racine (types + `scripts/check-architecture.mjs`).
