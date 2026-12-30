import { useCallback } from "react";

import { useStore } from "@casier/ui/hooks/use-store";

import { createEntry, type EntryDraft, restoreEntry, updateEntry, type VaultEntry } from "../domain/entry";
import { entriesOf } from "../infrastructure/vault-repository";

/** Entrées du trousseau du compte (`null` tant que le navigateur n'a pas été lu), et actions. */
export function useVault(accountId: string) {
  const store = entriesOf(accountId);
  const entries = useStore(store);
  const current = useCallback(() => store.get() ?? [], [store]);

  const add = useCallback(
    (draft: EntryDraft): VaultEntry => {
      const entry = createEntry(draft, crypto.randomUUID(), accountId, Date.now());
      store.set([entry, ...current()]);
      return entry;
    },
    [accountId, store, current],
  );

  const update = useCallback(
    (id: string, draft: EntryDraft) => store.set(updateEntry(current(), id, draft, Date.now())),
    [store, current],
  );

  /** Supprime et renvoie de quoi annuler (l'entrée revient à sa position). */
  const remove = useCallback(
    (id: string) => {
      const list = current();
      const index = list.findIndex((e) => e.id === id);
      store.set(list.filter((e) => e.id !== id));
      return () => {
        if (index >= 0) store.set(restoreEntry(current(), list[index], index));
      };
    },
    [store, current],
  );

  return { entries, add, update, remove };
}
