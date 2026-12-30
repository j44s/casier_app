# @casier/articles — Articles

Écran `/articles` (espace entreprise, libellé « Articles ») : la base article de l'entreprise ouverte (produits et
prestations, prix unitaire HT, taux de TVA, unité, actif / inactif). Ses composants, son hook et son domaine restent
réutilisés par le facturier (`@casier/facturier`) et les factures (`@casier/factures`).

## Parcours

- **Liste** (`ui/articles-tab.tsx`, `ArticlesTab`) : « Ajouter un article » ; recherche (code, désignation,
  détail), filtre Tous / Biens / Services, interrupteur **« En erreur »** (articles incomplets, avec leur nombre ;
  repérés dans la liste par un liseré et une icône) ; interrupteur « Actif » sur chaque ligne ; menu Modifier,
  Supprimer (message avec « Annuler »).
- **Ajout / modification** (`ui/article-sheet.tsx`) : code produit (unique, en majuscules), type du bien,
  désignation, détail (1 024 caractères), prix unitaire HT (`AmountField`, saisie « terminal »), taux de TVA, unité,
  statut ; **récapitulatif** Montant HT / TVA / TTC d'une unité, recalculé à la saisie.

## Structure

```
src/
  page.tsx                         écran `/articles` : en-tête, lecture des droits (`articles`), `ArticlesTab`
  domain/article.ts                Article, taux de TVA, unités, validateArticle, hasIssues, articleTotals, filterArticles
  infrastructure/
    articles-repository.ts         articlesOf(companyId) : Store par entreprise
    demo-data.ts                   six articles, dont un sans prix (« En erreur ») et un inactif
  application/use-articles.ts      useArticles : articles, add, update, setActive, remove, restore
  ui/articles-tab.tsx, article-sheet.tsx
  i18n/                            fr.json, en.json ; messages.ts généré
```

## Données et persistance

| Donnée                   | Clé localStorage                 | Portée         |
| ------------------------ | -------------------------------- | -------------- |
| Articles de l'entreprise | `casier.articles.v1.<companyId>` | par entreprise |

Prix en **centimes** (`unitPriceCents`, `null` = à compléter) ; le formulaire travaille en écriture canonique
(« 12,50 ») avec `@casier/core/amount`. Les taux de TVA sont nommés (`normal`, `reduit`…) : une clé de traduction ne
peut pas contenir de point.

## Droits

Service `articles` (`packages/core/src/services.ts`, route `/articles` dans `packages/core/src/routes.ts`).
`page.tsx` lit les droits et les passe à `ArticlesTab` en `rights` (le composant n'appelle jamais `can`).
Sans `update`, l'interrupteur « Actif » est désactivé.

## Utilisé ailleurs

- Route `app/src/app/(app)/articles/page.tsx` et entrée « Articles » de la barre latérale (`app/src/components/shell/app-sidebar.tsx`).
- `@casier/facturier` : `useArticles`, `ArticleSheet`, `domain/article`.
- `@casier/factures` : `vatPercent` (`domain/article`).

## Migration

Remplacer `infrastructure/articles-repository.ts` par l'API et `useArticles` par des hooks TanStack Query de même
forme ; `domain/` (TVA, contrôles) reste tel quel, côté serveur aussi.

## Points d'attention

- TVA arrondie au centime sur le total de la ligne (`articleTotals`), pas sur le prix unitaire.
- « En erreur » = l'article ne passerait pas le formulaire (`hasIssues`), sans tenir compte des doublons de code.
