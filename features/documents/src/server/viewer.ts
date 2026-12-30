import "server-only";

import { cookies } from "next/headers";

import { activeRole, DEFAULT_ACCOUNT, DEMO_ACCOUNTS } from "@casier/core/demo-accounts";
import { canSeePrivate } from "../domain/private-folder";
import { type Action, actionsFor, isGrantable } from "@casier/core/services";
import { COMPANY_COOKIE, SESSION_COOKIE } from "@casier/core/session";

export type Viewer = {
  accountId: string;
  role: string;
  canSeePrivate: boolean;
  /**
   * Actions sur les fichiers permises par le rôle (périmètre de `@casier/core/services`) : un invité n'a que la
   * lecture. Les droits personnalisés (Administration) restent dans le navigateur de la maquette : non vérifiés ici.
   */
  documentActions: readonly Action[];
  /** Actions du service « banque » (payer une facture demande `update`) : aucune hors du rôle adhérent. */
  bankActions: readonly Action[];
};

/**
 * Compte qui fait la requête, d'après le cookie de session, avec son rôle dans l'entreprise sélectionnée (cookie
 * d'entreprise, même règle que le navigateur : `activeRole`). Les requêtes sans session sont déjà refusées (401) par
 * `app/src/proxy.ts` ; le compte par défaut n'est qu'un filet si une route était appelée hors du proxy.
 */
export async function currentViewer(): Promise<Viewer> {
  const jar = await cookies();
  const id = jar.get(SESSION_COOKIE)?.value;
  const account = DEMO_ACCOUNTS.find((a) => a.id === id) ?? DEFAULT_ACCOUNT;
  const role = activeRole(account, jar.get(COMPANY_COOKIE)?.value);
  return {
    accountId: account.id,
    role,
    canSeePrivate: canSeePrivate(role),
    documentActions: actionsFor("documents", role),
    bankActions: isGrantable("banque", role) ? actionsFor("banque", role) : [],
  };
}
