/** Entrées du trousseau : types et opérations pures sur la liste. */

/** Un mot de passe du trousseau. */
export type VaultEntry = {
  id: string;
  site: string;
  url: string;
  login: string;
  password: string;
  comment: string;
  /** Partagé avec les propriétaires du coffre : « mot de passe entreprise » (sinon personnel). */
  shareOwners: boolean;
  /** Partagé avec les collaborateurs du cabinet. */
  shareFirm: boolean;
  createdAt: number;
  updatedAt: number;
  createdBy: string;
};

export type EntryDraft = Pick<
  VaultEntry,
  "site" | "url" | "login" | "password" | "comment" | "shareOwners" | "shareFirm"
>;

export const LIMITS = { site: 60, login: 50, password: 50, comment: 255 } as const;

/** Nouvelle entrée créée par `accountId` à partir du formulaire. */
export const createEntry = (draft: EntryDraft, id: string, accountId: string, now: number): VaultEntry => ({
  ...draft,
  id,
  createdAt: now,
  updatedAt: now,
  createdBy: accountId,
});

/** Remplace les champs du formulaire d'une entrée et met à jour sa date de modification. */
export const updateEntry = (entries: VaultEntry[], id: string, draft: EntryDraft, now: number): VaultEntry[] =>
  entries.map((e) => (e.id === id ? { ...e, ...draft, updatedAt: now } : e));

/** Remet une entrée supprimée à sa place (sauf si elle est déjà revenue). */
export function restoreEntry(entries: VaultEntry[], entry: VaultEntry, index: number): VaultEntry[] {
  if (index < 0 || entries.some((e) => e.id === entry.id)) return entries;
  return [...entries.slice(0, index), entry, ...entries.slice(index)];
}
