/* Droits d'accès d'un utilisateur : permissions personnalisées ou celles de son rôle. */
import type { Role } from "@casier/core/roles";
import { compactPermissions, defaultPermissions, expandPermissions, type Permission } from "@casier/core/services";

/** Permissions en cours d'édition : celles du rôle (`custom` faux) ou personnalisées. */
export type AccessDraft = { custom: boolean; permissions: Permission[] };

const same = (a: Permission[], b: Permission[]) => a.length === b.length && a.every((p) => b.includes(p));

/** Permissions à enregistrer : `null` si elles reviennent à celles du rôle. */
export function normalizeAccess(draft: AccessDraft, role: Role | null): Permission[] | null {
  if (!draft.custom) return null;
  const compact = compactPermissions(expandPermissions(draft.permissions, role), role);
  const defaults = compactPermissions(expandPermissions(defaultPermissions(role), role), role);
  return same(compact, defaults) ? null : compact;
}
