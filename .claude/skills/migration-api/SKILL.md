---
name: migration-api
description: Remplace la persistance simulée d'un écran Casier (localStorage, données de démo) par une vraie API HTTP avec TanStack Query, sans toucher au domaine ni à l'interface. À utiliser pour brancher un écran sur un backend ou préparer la migration vers l'application réelle.
---

# Migration d'un écran vers une vraie API

Principe (ADR 0001 et 0003) : seuls `infrastructure/` et `application/` changent. Modèle déjà branché sur une API :
`features/documents` (client HTTP en `infrastructure/`, hooks TanStack Query en `application/`, handlers en
`server/routes/` réexportés par `app/src/app/api/**/route.ts`).

## Étapes

1. **Lire** le README de l'écran, section « Migration » : elle liste les stores, clés et comportements simulés.
2. **Contrat** : écrire les types de requêtes et réponses à partir des types de `domain/` (ne pas les dupliquer).
3. **Client** : `infrastructure/<écran>-api.ts`, fonctions `fetch` typées qui renvoient des types du domaine et
   lèvent une erreur lisible si `!res.ok`. Pas de React ici.
4. **Hooks** : dans `application/`, remplacer `useStore(store)` par `useQuery({ queryKey: ["<écran>", id], queryFn })`
   et chaque action par `useMutation` + `queryClient.invalidateQueries` (ou mise à jour optimiste). **Garder la même
   signature de hook** pour que `ui/` ne change pas ; ajouter `isLoading` / `error` si l'interface doit les montrer.
5. **Simulations à retirer** : délais (`wait`), relèves factices, `infrastructure/demo-data.ts`, `seed`.
6. **Règles métier côté serveur** : ce qui protège des données (droits, validation, tri automatique…) doit aussi
   tourner côté serveur. Les fonctions de `domain/` sont pures et réutilisables telles quelles.
7. **Droits** : le serveur vérifie `hasPermission` (`@casier/core/services`) ; l'interface garde `can(…)` pour
   l'affichage.
8. **Données existantes** : si des utilisateurs ont des données en localStorage, prévoir un import unique ou les
   ignorer explicitement (le dire dans le README).
9. **Mettre à jour** le README (« Données et persistance », « Migration ») et lancer `/verifier`.

## Squelette

```ts
// infrastructure/notes-api.ts
export async function listNotes(companyId: string): Promise<Note[]> {
  const res = await fetch(`/api/companies/${companyId}/notes`);
  if (!res.ok) throw new Error(`Notes indisponibles (${res.status})`);
  return res.json();
}
```

```ts
// application/use-notes.ts
export function useNotes(companyId: string) {
  const qc = useQueryClient();
  const { data: notes = [] } = useQuery({ queryKey: ["notes", companyId], queryFn: () => listNotes(companyId) });
  const add = useMutation({
    mutationFn: (draft: Draft) => createNote(companyId, draft),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notes", companyId] }),
  });
  return { notes, add: add.mutateAsync };
}
```
