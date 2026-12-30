# @casier/tableau-de-bord — Tableau de bord

Indicateurs et graphiques animés de l'entreprise courante, dans l'espace entreprise (`/tableau-de-bord`) :
trésorerie, chiffre d'affaires et charges, écart avec l'an dernier, répartition des charges, principaux clients,
délais de paiement, tenue comptable et pièces déposées. **Maquette** : chiffres fictifs, stables par entreprise.

## Parcours

- **Période** : filtre unique (3, 6 ou 12 mois) au-dessus de tous les graphiques ; les indicateurs se comparent à
  la période précédente de même durée.
- **Indicateurs** (`KpiTile`) : chiffre d'affaires, charges, résultat, trésorerie, avec courbe et évolution.
- **Graphiques** (`ui/charts/*`) : aire (trésorerie), barres groupées (CA / charges), barres divergentes (écart
  avec l'an dernier), barre segmentée (charges), barres classées (clients), colonnes ordinales (délais), jauge
  (tenue comptable, avec un lien vers `/documents`), calendrier (pièces déposées par jour).
- **Animations** : à l'apparition à l'écran et à chaque changement de période ou d'entreprise (les graphiques sont
  remontés avec une `key`). Désactivées si l'utilisateur a demandé de réduire les animations.
- Squelette côté serveur et pendant l'hydratation : les mois et les dates sont relatifs au jour.

## Structure

```
src/
  domain/
    dashboard.ts       Month (mois AAAA-MM), Share, Dashboard ; identifiants des postes de charges
                       (EXPENSE_CATEGORIES) et des délais de paiement (PAYMENT_DELAYS) ; formats euros /
                       compactEuros (selon la langue)
  infrastructure/
    demo-data.ts       dashboardFor(companyId) : chiffres fictifs (générateur déterministe mulberry32)
  application/
    use-dashboard.ts   useDashboard(companyId) : null côté serveur, puis le tableau de bord
  ui/
    chart-kit.tsx      briques communes : palette (VizRoot), apparition, CountUp, graduations, carte, légende,
                       infobulle, tableau pour lecteurs d'écran
    charts.tsx         KpiTile et les huit graphiques
    use-formats.ts     useFormats() : montants, mois et dates dans la langue de l'interface
  i18n/
    fr.json, en.json   textes de l'écran (espace « tableau-de-bord », ADR 0009) ; messages.ts généré
  page.tsx             mise en page et filtre de période (route /tableau-de-bord)
```

## Données et persistance

Aucune donnée enregistrée. `dashboardFor` tire les chiffres de l'identifiant de l'entreprise (mêmes valeurs à chaque
visite) ; les mois et les dates sont relatifs au jour, d'où un calcul dans le navigateur seulement.

## Droits

Service `tableau-de-bord` (`packages/core/src/services.ts`) : `read` (consulter le tableau de bord).

## Utilisé ailleurs

- `app/src/app/(app)/tableau-de-bord/page.tsx` : route mince vers `@casier/tableau-de-bord/page`.

## Migration vers une vraie API

1. Exposer les chiffres du dossier tenu par le cabinet (ex. `GET /api/entreprises/<id>/tableau-de-bord`) au format
   `Dashboard` de `domain/dashboard.ts` (24 mois, du plus ancien au plus récent, pour comparer à l'an dernier).
2. Dans `application/use-dashboard.ts`, remplacer `dashboardFor` par `useQuery` (clé : l'entreprise), en gardant le
   retour `Dashboard | null` (null pendant le chargement : la page affiche déjà son squelette).
3. Supprimer `infrastructure/demo-data.ts`. `ui/` et `domain/` ne changent pas.

## Points d'attention

- Couleurs : palette catégorielle validée, définie en variables CSS dans `VizRoot` (`ui/chart-kit.tsx`), avec ses
  teintes pour le mode sombre. Ne pas réordonner `SERIES`. Quatre teintes claires sont sous 3:1 de contraste : les
  graphiques qui les utilisent affichent leurs valeurs et un tableau `SrTable`.
- Les graphiques avec axes et libellés sont dessinés au pixel près selon la largeur du conteneur (`useWidth`), pour
  ne pas déformer le texte ; seules la courbe des indicateurs et la jauge utilisent un `viewBox`.
- `CountUp` et les transitions respectent `prefers-reduced-motion`.
- La date « mis à jour par le cabinet » est fictive (la veille).
