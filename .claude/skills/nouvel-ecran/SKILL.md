---
name: nouvel-ecran
description: Crée un nouvel écran Casier de bout en bout — paquet features/<écran> en clean architecture, route Next.js mince, service et droits, entrée de barre latérale, README et CLAUDE.md. À utiliser dès qu'on demande une nouvelle page, un nouvel espace ou un nouveau module.
---

# Nouvel écran

Modèle à copier : `features/email` (le plus complet). Lire `docs/adr/0001-structure-du-code.md` si besoin.

## 1. Paquet `features/<écran>` (nom en kebab-case français : `notes-de-frais`)

```
features/<écran>/
  package.json     → copier celui d'email ; name "@casier/<écran>", description, exports des couches existantes
  tsconfig.json    → { "extends": "@casier/tsconfig/react-library.json", "include": ["src"] }
  README.md        → sections d'email/README.md (rôle, parcours, structure, données, droits, utilisé ailleurs, migration, attention)
  CLAUDE.md        → "@README.md" + 3 à 6 règles propres à l'écran
  src/
    domain/<objet>.ts                types + règles pures
    infrastructure/<écran>-repository.ts   stores (skill /store), demo-data.ts
    application/use-<objet>.ts       hooks
    ui/<composant>.tsx               composants
    page.tsx                         "use client" ; export default function <Nom>Page()
```

`exports` : `"./page"`, `"./domain/*": "./src/domain/*.ts"`, `"./application/*": "./src/application/*.ts"`,
`"./ui/*": "./src/ui/*.tsx"`. Dépendances habituelles : `@casier/account`, `@casier/core`, `@casier/ui`,
`lucide-react`, `sonner` (en `"*"` pour les @casier, versions du catalog pour les autres : `npm run deps:sync`).

## 2. Base de la page

```tsx
"use client";
import { PageStack } from "@casier/ui/components/page-stack";

export default function NotesDeFraisPage() {
  return (
    <PageStack>
      <div className="grid page-container grid-cols-[minmax(0,1fr)] gap-6 py-8">
        <div className="grid gap-1">
          <h1 className="text-2xl font-semibold">Notes de frais</h1>
          <p className="text-muted-foreground text-sm">Une phrase qui dit à quoi sert l'écran.</p>
        </div>
        {/* contenu ; onglets : StickyTabBar + Tabs variant="line" + TabSlider (voir parametres-entreprise/src/page.tsx) */}
      </div>
    </PageStack>
  );
}
```

`grid-cols-[minmax(0,1fr)]` évite qu'un enfant large (barre d'onglets, tableau) fasse déborder la page sur mobile.

## 3. Branchement

1. **Service** : `packages/core/src/services.ts` → ajouter l'id à `SERVICE_IDS` et une entrée à `SERVICES`
   (label, description, group `entreprise` | `utilisateur` | `cabinet`, actions utiles avec libellés, `staffOnly` si
   réservé au cabinet). Vérifier `defaultPermissions` pour les rôles concernés.
2. **Route** : `app/src/app/(app)/<route>/page.tsx` :
   ```tsx
   import NotesDeFraisPage from "@casier/notes-de-frais/page";

   // Écran : features/notes-de-frais/src/page.tsx
   export default function Page() {
     return <NotesDeFraisPage />;
   }
   ```
3. **Accès par l'adresse** : une ligne dans `packages/core/src/routes.ts` → `{ href, space, service }` (`space` :
   `entreprise` | `utilisateur`). Indispensable : sans elle, l'écran est refusé à tous ; avec elle, le serveur
   (`app/src/proxy.ts`) et le navigateur renvoient à l'accueil qui n'y a pas droit.
   **Navigation** : `app/src/components/shell/app-sidebar.tsx`, tableau `SPACES` → `{ href, label, icon }`
   (+ `other`, `legal` ou `settings` selon le groupe) ; les droits viennent de `routes.ts`.
4. **Dépendance de l'app** : ajouter `"@casier/<écran>": "*"` à `app/package.json`, puis `npm install`.
5. **README racine** : une ligne dans l'arborescence de la section « Organisation (monorepo) ».

## 4. Vérifier

Skill `/verifier`, puis `/capture-ecran` en clair (1440) et en mobile sombre (390).
