# @casier/actualites — Actualités du cabinet

Actualités publiées par le cabinet pour ses clients, sur la page `/actualites` (et en bloc sur l'accueil). Ce paquet
porte aussi la **liste des actualités** (store) et la **carte d'actualité**, partagées avec l'écran de gestion
(`@casier/gestion-actualites`). **Maquette** : les actualités sont générées puis enregistrées dans le navigateur.

## Parcours

- **Liste** (`page.tsx`) : actualités visibles par les clients (publiées et dont la date est atteinte), plus récentes
  d'abord, en grille de cartes, 20 à la fois (« Charger plus »).
- **Filtre par date de création** : raccourcis (Toutes, 30 derniers jours, 3 derniers mois, année en cours, année
  précédente) ou champs « Du » / « Au » ; une période inversée affiche une erreur.
- **Carte** (`ui/news-card.tsx`) : image (ou illustration teintée si l'image manque ou ne charge pas), date, titre,
  résumé et lien « Lire le détail » vers l'article.

## Structure

```
src/
  domain/
    news.ts               NewsItem, NewsConditions, LEGAL_FORMS, INCOME_CATEGORIES, sortNews, isNewsVisible,
                          formatNewsDate, conditionsSummary, upsertNews, removeNews
  infrastructure/
    news-repository.ts    newsStore (clé casier.news)
    demo-data.ts          DEFAULT_NEWS : 45 actualités générées (brouillons et ciblages inclus)
  application/
    use-news.ts           useNews() (liste + save / remove / reset), usePublishedNews()
  ui/
    news-card.tsx         NewsCard, NewsIllustration (vignette)
  i18n/                   fr.json, en.json (espace « actualites », ADR 0009) ; messages.ts généré
  page.tsx                liste filtrable (route /actualites)
```

## Données et persistance

| Donnée     | Clé localStorage | Portée                                        |
| ---------- | ---------------- | --------------------------------------------- |
| Actualités | `casier.news`    | navigateur (toutes entreprises, tous comptes) |

Tant que rien n'est enregistré, la liste vaut `DEFAULT_NEWS` (aussi rendue côté serveur). La première modification
depuis la gestion des actualités enregistre la liste entière ; « Rétablir les actualités de démonstration » supprime la
clé. La liste lue est toujours triée (`sortNews` : date décroissante, puis identifiant).

## Droits

Service `actualites` (`packages/core/src/services.ts`) : `read` (lire les actualités, page et bloc de l'accueil). La
rédaction relève du service `gestion-actualites` (collaborateurs).

## Utilisé ailleurs

- `@casier/accueil` : widget `news` (« Actualités de votre cabinet »), par le registre des widgets (ADR 0018).

- `features/accueil` : `usePublishedNews()` et `NewsCard` (dernières actualités de l'accueil).
- `features/gestion-actualites` : `useNews()`, `NewsCard`, `NewsIllustration` et le domaine (`isNewsVisible`,
  `formatNewsDate`, `conditionsSummary`, `LEGAL_FORMS`, `INCOME_CATEGORIES`).

## Migration vers une vraie API

Dans `infrastructure/` et `application/` seulement (ADR 0003, skill `/migration-api`) :

1. **Lecture** : `GET /actualites` (déjà triées, filtrées côté serveur pour les clients : publiées, date atteinte,
   activité NAF, forme juridique, catégorie de revenu, LDM de paie — le ciblage n'est **pas** appliqué aujourd'hui).
   `usePublishedNews` devient un `useQuery` sur cette liste ; la pagination « Charger plus » et le filtre par date
   peuvent passer en paramètres de requête.
2. **Gestion** : `useNews` lit la liste complète (brouillons compris) et passe `save` / `remove` en `useMutation`
   (`PUT /actualites/:id`, `DELETE /actualites/:id`) ; `reset` disparaît (propre à la démonstration).
3. **Images** : `imageUrl` est aujourd'hui une URL saisie librement ; un envoi de fichier passerait par l'API.
4. Supprimer `infrastructure/demo-data.ts` et `news-repository.ts`. `domain/news.ts` ne change pas.

## Points d'attention

- `published` absent vaut « publiée » (actualités enregistrées avant ce champ) : toujours tester `published !== false`.
- Dates au format `AAAA-MM-JJ`, comparées comme des chaînes et affichées en UTC (`formatNewsDate(iso, locale)`).
- Textes de l'interface dans `src/i18n/` (fr, en). Titres et résumés des actualités, formes juridiques et catégories
  de revenus sont des données : non traduits. `conditionsSummary(c, payrollLabel)` reçoit le libellé de la LDM de
  paie (`t("actualites:conditions.payrollEngagement")`), français par défaut.
- La liste est partagée par toutes les entreprises du navigateur : le ciblage (activités, conditions) n'est
  qu'enregistré, il ne filtre pas encore ce que voit un client.
