import "server-only";

import { NextResponse } from "next/server";

import { companyById } from "@casier/core/companies";
import { accountByIdentifier, rolesOf } from "@casier/core/demo-accounts";
import { ENVIRONMENTS } from "@casier/core/environments";

import type { LoginOptions } from "../../domain/login-options";

/**
 * GET /api/login-options?identifiant=… → environnements et rôles proposés à la connexion, avant le mot de passe
 * (route publique : aucune session à ce stade).
 * - Compte connu : ses environnements, et ses rôles avec le nom des entreprises de chacun.
 * - Identifiant inconnu : tous les environnements et aucun rôle, comme un compte à un seul rôle (le refus vient au
 *   mot de passe, avec un message vague). Seul un compte à plusieurs rôles se distingue ainsi (ADR 0017).
 * Maquette : les comptes viennent de `@casier/core` ; une vraie API lirait sa base.
 */
export function GET(req: Request) {
  const account = accountByIdentifier(new URL(req.url).searchParams.get("identifiant") ?? "");
  const options: LoginOptions = {
    environments: ENVIRONMENTS.filter((e) => !account || account.environments.includes(e.value)).map((e) => ({
      id: e.value,
      label: e.label,
    })),
    roles: account
      ? rolesOf(account).map((role) => ({
          id: role,
          companies: account.memberships
            .filter((m) => m.role === role)
            .map((m) => companyById(m.company)?.name ?? m.company),
        }))
      : [],
  };
  return NextResponse.json(options, { headers: { "Cache-Control": "no-store" } });
}
