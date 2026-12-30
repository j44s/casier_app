@README.md

## Règles pour cet écran

- Clean architecture (docs/adr/0001) : `ui/` passe par `application/use-news.ts`, jamais par `newsStore`.
- La liste reste triée : toute modification passe par une fonction pure de `domain/news.ts` qui renvoie une liste
  triée (`upsertNews`), et le `parse` du store trie ce qui est lu.
- Ne pas changer la clé `casier.news` ni le format (tableau de `NewsItem`) : les actualités déjà modifiées doivent
  rester lisibles. Un nouveau champ est facultatif dans `NewsItem`.
- Ce paquet est utilisé par l'accueil et la gestion des actualités : garder les exports `domain/*`,
  `application/*` et `ui/*` compatibles.
- Vérifier : `npm run typecheck` depuis la racine (types + `scripts/check-architecture.mjs`).
