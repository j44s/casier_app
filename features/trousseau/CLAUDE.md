@README.md

## Règles pour cet écran

- Clean architecture (docs/adr/0001) : `ui/` passe par `application/` ; règles de code et de mots de passe pures dans
  `domain/` (pas de React, pas de stockage).
- Verrouillage : ne pas changer les clés `casier.trousseau.*`, ni le format brut de l'empreinte du code, ni le
  stockage de la session (sessionStorage). La logique vit dans `infrastructure/security-repository.ts` et
  `application/use-vault-security.ts`.
- Jamais de mot de passe ni de code dans un export, un log ou une notification.
- Toute nouvelle donnée persistée passe par un store de `infrastructure/` (`createLocalStore`), jamais par
  `localStorage` en direct depuis `ui/` ou `application/`.
- Vérifier : `npm run typecheck` depuis la racine (types + `scripts/check-architecture.mjs`).
