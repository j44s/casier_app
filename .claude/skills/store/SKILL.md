---
name: store
description: Ajoute ou modifie une donnée persistée dans un écran Casier avec le port Store (createLocalStore, storeFamily, useStore) — réglages, liste, état par compte ou par entreprise. À utiliser au lieu d'écrire du localStorage ou du useSyncExternalStore à la main.
---

# Donnée persistée (Store)

Référence : `packages/core/src/store.ts`, ADR 0003, exemple complet `features/email/src/infrastructure/email-repository.ts`.

## Règles

- Jamais `localStorage`, `useSyncExternalStore` ni de liste d'abonnés dans un écran : un store dans `infrastructure/`.
- Clé : `casier.<écran>[.<sous-objet>][.<id>]`. **Ne jamais renommer une clé existante ni changer son format** sans
  migration dans `parse` : les données déjà enregistrées doivent rester lisibles.
- Valeur que le serveur doit lire, ou qui doit expirer seule : `createCookieStore({ key: "casier-…", initial,
  maxAgeDays, parse })` (même interface ; voir `features/informations`, consentement aux cookies). Sinon, localStorage.
- `initial` = valeur rendue côté serveur. Elle doit être identique au premier rendu client (sinon écart d'hydratation).
- Les transformations sont des fonctions pures dans `domain/` ; `application/` fait `store.set((prev) => op(prev, …))`.

## Recettes

```ts
// infrastructure/<écran>-repository.ts
import { createLocalStore, storeFamily } from "@casier/core/store";

// Réglages simples, complétés par les valeurs par défaut quand on en ajoute de nouveaux
export const settingsStore = createLocalStore<Settings>({
  key: "casier.notes.settings",
  initial: DEFAULT_SETTINGS,
  parse: (stored) => ({ ...DEFAULT_SETTINGS, ...(stored as Partial<Settings>) }),
});

// Un store par entreprise, avec des données de démo créées au premier accès puis enregistrées
export const notesOf = storeFamily((companyId: string) =>
  createLocalStore<Note[]>({ key: `casier.notes.${companyId}`, initial: [], seed: () => demoNotes(companyId) }),
);
```

```ts
// application/use-notes.ts
import { useStore } from "@casier/ui/hooks/use-store";

export function useNotes(companyId: string) {
  const store = notesOf(companyId);
  const notes = useStore(store);
  return {
    notes,
    add: (draft: Draft) => store.set((list) => addNote(list, draft, new Date())), // addNote : domain/
    reset: () => store.reset(),
  };
}
```

- Valeur seulement en mémoire (le temps de la visite) : `createMemoryStore` (voir `packages/account/src/lib/current-company.ts`).
- Données dont la date ou l'id doit être stable (dates relatives, `crypto.randomUUID`) : `seed`, jamais `initial`.
- Afficher un squelette tant qu'on est côté serveur : `initial` à `null`, et `settings === null` → `<Skeleton />`.
- Exclure une donnée sensible de l'export RGPD : `features/donnees-personnelles` (préfixes exclus).
