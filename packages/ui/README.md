# @casier/ui — design system

Composants et styles communs à tous les écrans (ADR 0005). Dépend seulement de `@casier/core` (types, textes
communs). Les textes des composants sont dans l'espace de noms « common » de `@casier/core` (`packages/core/src/i18n`).

| Import                                    | Contenu                                                                                                              |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `@casier/ui/globals.css`                  | Thème Tailwind v4 (couleurs, barre latérale claire ou sombre, bandeau `viewer` toujours sombre, rayons, police…)     |
| `@casier/ui/lib/utils`                    | `cn()` (clsx + tailwind-merge)                                                                                       |
| `@casier/ui/lib/download`                 | `downloadBlob(blob, nom)` : fait télécharger un contenu produit dans le navigateur                                   |
| `@casier/ui/hooks/use-store`              | `useStore(store)` : relie un `Store` de `@casier/core/store` à React                                                 |
| `@casier/ui/hooks/use-mobile`             | `useIsMobile()`                                                                                                      |
| `@casier/ui/hooks/use-i18n`               | `LocaleProvider`, `useLocale()`, `useTranslation(ns)` (react-i18next sur la langue du profil, ADR 0009)              |
| `@casier/ui/hooks/use-active-section`     | `useActiveSection(ids)` : section en cours de lecture d'un sommaire, `goTo(id)`                                      |
| `@casier/ui/hooks/use-amount-breakdown`   | `useAmountBreakdown({ gross, vat, net })` : TTC, TVA, HT complétés à partir de deux (`completeAmounts`)              |
| `@casier/ui/components/<shadcn>`          | shadcn sur **Base UI** : button, dialog, sheet, select, tabs, sidebar…                                               |
| `@casier/ui/components/alert`             | `Alert` (variantes `default`, `destructive`, `warning`), `AlertTitle`, `AlertDescription`                            |
| `@casier/ui/components/page-stack`        | `PageStack` : base de chaque écran (avec `div.page-container`)                                                       |
| `@casier/ui/components/tab-slider`        | `StickyTabBar`, `TabSlider` : onglets collants et contenu qui glisse                                                 |
| `@casier/ui/components/data-table`        | `SearchField`, `SortableHead`, `sortRows`, `usePagination`, `TablePagination`, `FilterBar`, `EmptyState`             |
| `@casier/ui/components/filters`           | `FacetFilter`, `PeriodFilter`, `FilterChip`                                                                          |
| `@casier/ui/components/fullscreen-dialog` | Fenêtre plein écran (aperçu de fichier)                                                                              |
| `@casier/ui/components/initials`          | `Initials` : pastille d'initiales colorée ; `initialsOf(nom)`, `hueOf(texte, teintes?)` (teinte stable)              |
| `@casier/ui/custom/amount-input`          | `AmountInput` : montant saisi comme sur un terminal de paiement (règles : `@casier/core/amount`)                     |
| `@casier/ui/custom/edit-sheet`            | Formulaire en panneau : `EditSheet`, `InfoGrid` / `InfoItem`, `FormField`, `TextField`, `SelectField`, `AmountField` |
| `@casier/ui/custom/amount-card`           | `AmountCard` : carte d’un montant (icône, libellé, montant, légende), teinte `sky`, `red` ou `emerald`               |
| `@casier/ui/custom/count-card`            | `CountCard` : carte d’un compteur (icône, nombre, libellé), lien facultatif (`link` : le `Link` de l’écran)          |
| `@casier/ui/custom/error-boundary`        | `ErrorBoundary` : limite d’erreur, `fallback(reset)` affiché à la place du contenu en échec                          |
| `@casier/ui/custom/state-filter`          | `StateFilter` : filtre par état d’une liste (« Tous », « En cours »…) avec compteurs                                 |
| `@casier/ui/custom/status-badge`          | `StatusBadge` : pastille d’état (`neutral`, `info`, `warning`, `success`, `danger`)                                  |
| `@casier/ui/widgets/define-widget`        | `defineWidget` (un widget, ou un tableau avec `id`), `widgetOf` : fiches des widgets de l’accueil (ADR 0018)         |
| `@casier/ui/widgets/widget-size`          | `useWidgetSize`, `widgetVariant`, `WidgetSizeProvider` : taille donnée à un widget, variante d’affichage             |

## Règles

- Base UI, pas Radix : `render={<Link />}` au lieu de `asChild`, `nativeButton={false}` si le bouton n'est pas un
  `<button>`.
- Un composant utile à deux écrans descend ici ; un composant propre à un écran reste dans son `ui/`.
- `src/components/` : composants **shadcn** (générés) ; `src/custom/` : composants **développés pour le projet**
  (ADR 0005). Un nouveau composant maison va dans `custom/`.
- `AmountInput` échange le montant en écriture canonique (« 1234,50 », « » si vide) ; les chiffres tapés entrent par
  la droite (1 → 0,01 ; 12 → 0,12), un collage est lu comme un montant décimal, `max` bloque la saisie au-delà.
  Contrôles : `amountError(texte, { required, positive, min, max })` de `@casier/core/amount`. `suggestion` : montant
  proposé, affiché en indication tant que le champ est vide (jamais écrit à la place de l'utilisateur).
- Les fichiers shadcn exportent toutes leurs pièces, même inutilisées : ne pas les « nettoyer » (`npm run deadcode`
  les ignore).
- Les classes Tailwind des écrans sont générées grâce aux `@source` de `app/src/app/globals.css`.
