import "server-only";

import { cookies } from "next/headers";

import { activeCompanyId, activeRole, DEFAULT_ACCOUNT, DEMO_ACCOUNTS } from "@casier/core/demo-accounts";
import type { Role } from "@casier/core/roles";
import { COMPANY_COOKIE, SESSION_COOKIE } from "@casier/core/session";

export type TiersViewer = {
  accountId: string;
  companyId: string;
  role: Role;
};

/** Compte, entreprise et rôle actifs de la requête, d'après les cookies de session et d'entreprise. */
export async function currentViewer(): Promise<TiersViewer> {
  const jar = await cookies();
  const id = jar.get(SESSION_COOKIE)?.value;
  const account = DEMO_ACCOUNTS.find((a) => a.id === id) ?? DEFAULT_ACCOUNT;
  const picked = jar.get(COMPANY_COOKIE)?.value;
  const companyId = activeCompanyId(account, picked);
  const role = activeRole(account, picked);
  return { accountId: account.id, companyId, role };
}
