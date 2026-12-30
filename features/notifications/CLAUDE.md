@README.md

## Règles pour cet écran

- Clean architecture (docs/adr/0001) : `ui/` passe par `application/` ; filtres, droits et préférences sont des
  fonctions pures de `domain/` (pas de React, pas de localStorage).
- Nouveau type d'événement : l'ajouter à `EVENT_TYPES`, `EVENT_SERVICE` (`domain/notification.ts`),
  `EVENT_GROUPS` (`domain/preferences.ts`), `EVENT_STYLE` (`ui/event-icon.tsx`) et `events.<type>` (libellé et
  description) dans `src/i18n/fr.json` et `en.json`, puis `npm run i18n` ; `parsePreferences` complète les
  préférences déjà enregistrées.
- Ne pas changer les clés `casier.notifications` / `casier.notification-preferences` ni leur format JSON.
- Les notifications n'existent que dans le navigateur : utiliser `ready` de `useNotifications()` pour le squelette,
  jamais de génération au rendu serveur (écart d'hydratation).
- Vérifier : `npm run typecheck` depuis la racine (types + `scripts/check-architecture.mjs`).
