# @casier/web — application Next.js

Assemble les écrans : routes, mise en page et coque. **Aucun écran n'est codé ici** (ADR 0001) : chaque page importe
celui de son paquet `features/<écran>`.

```
src/
  app/
    layout.tsx, providers.tsx      racine : police, thème, TanStack Query, Toaster
    login/page.tsx                 → @casier/login/page
    (app)/layout.tsx               coque : barre latérale + en-tête, contrôle d'accès par service
    (app)/<route>/page.tsx         → @casier/<écran>/page (une page = 2 lignes)
    api/**/route.ts                → réexporte @casier/documents/server/routes/* (+ config de segment)
  components/shell/
    app-sidebar.tsx                navigation des deux espaces (entreprise, utilisateur), groupes, pastilles
    app-shell.tsx, space-header.tsx, app-actions.tsx, user-menu.tsx, access-denied.tsx
storage/                           fichiers déposés (serveur de démonstration ; ignoré par le bundle)
```

## Ajouter une page

Skill `/nouvel-ecran` : route mince, entrée dans `SPACES` de `app-sidebar.tsx` (avec son `service`), dépendance
`@casier/<écran>` dans ce `package.json`, puis `npm install`.

## Configuration

`next.config.ts` exclut `storage/` du bundle serveur. Variables : `STORAGE_DIR`, `MAX_UPLOAD_MB` (voir README racine).
`AGENTS.md` est écrit par `next dev` : ne pas le modifier.
