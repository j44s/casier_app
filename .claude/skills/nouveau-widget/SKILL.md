---
name: nouveau-widget
description: Ajoute un widget à l'accueil Casier — composant et fiche defineWidget dans le paquet de son écran ou module, textes fr/en, registre généré. À utiliser dès qu'on demande un nouveau bloc, une nouvelle carte ou un nouveau widget sur l'accueil.
---

# Nouveau widget de l'accueil

Référence : ADR 0018, `packages/ui/src/widgets/define-widget.ts`, README de `features/accueil`. Exemples :
`features/factures/src/ui/widgets/` (compteur), `features/banque/src/ui/widgets/` (montant),
`features/nouveautes/` (module créé pour un widget).

## Règles

- Le widget vit dans le paquet **de son sujet** (`features/<paquet>/src/ui/widgets/`), jamais dans l'accueil ni dans
  `packages/`. Sujet sans paquet : créer un module sans page (`package.json`, `tsconfig.json`, README, CLAUDE.md, sur
  le modèle de `features/livrables`), puis `npm install`.
- **Rien à écrire à la main dans `features/accueil`** : le registre (`ui/widgets.generated.ts`) et les dépendances de
  l'accueil sont générés par `npm run widgets`.
- Identifiant unique dans l'application : le nom du fichier pour une fiche à un widget
  (`invoices-to-approve.widget.tsx` → `invoicesToApprove`), l'`id` littéral de chaque entrée pour une fiche en
  tableau (plusieurs widgets du même paquet, ex. `features/informations/src/ui/widgets/informations.widget.tsx`).
  Pour ajouter un widget à un paquet qui a déjà une fiche en tableau, ajouter une entrée au tableau.
  **Ne jamais renommer une fiche ni changer un `id` existant** : le widget disparaîtrait de l'accueil de ceux qui
  l'affichent (il retourne au catalogue).
- Le composant est sans propriété : il charge ses données par `application/` (chiffres de démonstration dans
  `infrastructure/`), remplit sa case (`h-full`) et s'adapte à sa largeur par requêtes de conteneur (`@container`,
  `@md:`), pas à celle de l'écran. Réutiliser `CountCard` ou `AmountCard` de `@casier/ui/custom` quand ils suffisent.
- Droits : `service` de la fiche (`null` = visible de tous les rôles qui ont un accueil ; l'invité n'en a pas). Pas
  de `can(...)` dans le composant pour s'afficher ou non : l'accueil s'en charge.
- Première visite : `firstVisit` seulement si le produit le demande (aujourd'hui : bannière 1, sécurité 2). Sans lui,
  le widget n'apparaît que dans le catalogue « Ajouter un widget » du réglage.

## Étapes

1. Composant `ui/widgets/<nom>-widget.tsx` :

   ```tsx
   "use client";

   import { BadgeCheck } from "lucide-react";

   import { CountCard } from "@casier/ui/custom/count-card";
   import { useTranslation } from "@casier/ui/hooks/use-i18n";

   import { useInvoicesToApprove } from "../../application/use-invoices-to-approve";
   // Déclare l'espace de noms du paquet à l'application, qui affiche ce widget sur l'accueil.
   import type {} from "../../i18n/messages";

   export function InvoicesToApproveWidget() {
     const { t } = useTranslation("factures");
     return <CountCard icon={BadgeCheck} count={useInvoicesToApprove()} label={t("widgets.invoicesToApprove.title")} />;
   }
   ```

2. Fiche `ui/widgets/<nom>.widget.tsx` (sans `"use client"`, export par défaut, import dynamique du composant) :

   ```tsx
   import { BadgeCheck } from "lucide-react";

   import { defineWidget } from "@casier/ui/widgets/define-widget";

   export default defineWidget({
     icon: BadgeCheck,
     service: "factures",
     min: { w: "1/4", px: 120 }, // taille minimale : fraction de la largeur, hauteur en pixels
     load: () => import("./invoices-to-approve-widget").then((m) => ({ default: m.InvoicesToApproveWidget })),
   });
   ```

   Plusieurs widgets dans le même paquet : `defineWidget([{ id: "invoicesToApprove", … }, { id: "…", … }])`.
   Largeurs en **fraction de la grille** (`"1/4"`, `"1/3"`, `"1/2"`, `1`), converties pour 12, 8, 6 ou 4 colonnes
   selon l'écran (arrondi au-dessus) : vérifier que le minimum reste lisible sur 4 colonnes (`"1/4"` = 1 colonne).
   Hauteur minimale : 120 px. Pas de taille par défaut : un widget ajouté arrive à sa taille minimale, puis la personne
   l'agrandit. `firstVisit: { order, w?, px? }` seulement si le produit l'affiche à la première visite.
   **Adapter l'affichage à la taille donnée** dans le composant :

   ```tsx
   import { useWidgetSize, widgetVariant } from "@casier/ui/widgets/widget-size";

   const variant = widgetVariant(useWidgetSize(), { compact: { maxHeight: 150 } }, "full");
   ```

   Seuils `min…`/`max…` en pixels (`Width`, `Height`) ou en part de la grille (`Share`, de 0 à 1) ; la première
   variante qui convient l'emporte, sinon la valeur de repli (aussi avant la première mesure). Exemples :
   `features/informations/src/ui/widgets/security-widget.tsx`, `features/ventes/src/ui/widgets/sales-widget.tsx`.

3. Textes dans `src/i18n/fr.json` **et** `en.json` du paquet : `widgets.<id>.name` (catalogue, barre du réglage) et
   `widgets.<id>.description` (catalogue), plus les textes affichés par le composant.
4. Exporter `./ui/*` (et `./application/*` si besoin) dans le `package.json` du paquet s'il ne le fait pas déjà.
5. `npm run widgets`, puis `npm install` si le script l'annonce (nouvelle dépendance de l'accueil), puis `npm run i18n`.
6. Mettre à jour le tableau des widgets du README de `features/accueil` et la section « Utilisé par » du README du
   paquet.
7. `/verifier`, puis `/capture-ecran` sur `/reglages-accueil` (le widget est dans le catalogue ; « Ajouter », puis
   « Enregistrer ») et sur `/` en clair et en sombre, aux quatre tailles d'écran (1440, 1100, 800 et 390 px de large).

## Pièges

- `npm run typecheck` échoue si le registre n'est pas régénéré, si l'identifiant existe déjà ou s'il manque un nom ou
  une description : lancer `npm run widgets` et lire son message.
- Import statique du composant dans la fiche : son code serait chargé même masqué. Toujours `load: () => import(…)`.
- Un widget qui lève une erreur affiche « Ce widget n'a pas pu s'afficher » avec « Réessayer » sans bloquer
  l'accueil : vérifier quand même sa console.
