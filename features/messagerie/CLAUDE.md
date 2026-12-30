@README.md

## Règles pour cet écran

- Clean architecture (docs/adr/0001) : `ui/` passe par `application/` (y compris pour l'annuaire : `contacts`,
  `contactById`, `clientOf`) ; les règles de lecture et d'envoi vivent dans `domain/conversation.ts` et restent pures
  (date et identifiant passés en paramètres).
- Toute donnée persistée passe par un store de `infrastructure/messagerie-repository.ts` ; ne pas changer la clé
  `casier.messagerie.v2` ni le format `Conversation[]` (conversations déjà enregistrées par les utilisateurs).
- Toujours préciser le point de vue (`perspective`) : un même message est « à moi » côté entreprise et « au client »
  côté cabinet (`isMine` dans `ui/thread.tsx`).
- Les fichiers joints passent par l'API publique de `@casier/documents` (`application/`, `domain/`, `ui/`), jamais
  par son `infrastructure/`.
- Vérifier : `npm run typecheck` depuis la racine (types + `scripts/check-architecture.mjs`).
