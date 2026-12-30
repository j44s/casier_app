@README.md

## Règles pour cet écran

- `domain/login.ts` reste pur (validation, identifiants des étapes) ; les textes sont dans `src/i18n/` (ADR 0009).
- Ne pas révéler l'existence d'un compte (erreur de connexion et « mot de passe oublié » restent vagues).
- La session s'ouvre uniquement par `SignInLoader` (`@casier/session-loader/ui/sign-in-loader`).
- Comptes et mots de passe de démonstration : `@casier/core/demo-accounts`, documentés dans le README racine.
