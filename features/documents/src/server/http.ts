import "server-only";

import { NextResponse } from "next/server";

import { StorageError } from "./storage";

/**
 * Transforme une erreur en réponse JSON `{ error, code, params }` : `error` en français (repli), `code` et `params`
 * traduits par le navigateur (`serverErrors.<code>`, ADR 0009).
 */
export function errorResponse(err: unknown) {
  if (err instanceof StorageError) {
    return NextResponse.json(
      { error: err.message, ...(err.code ? { code: err.code, params: err.params } : {}) },
      { status: err.status },
    );
  }
  console.error(err);
  return NextResponse.json({ error: "Erreur interne du serveur", code: "internal" }, { status: 500 });
}

export function parseParentId(value: unknown): string | null {
  if (value === null || value === undefined || value === "" || value === "root") return null;
  if (typeof value !== "string") throw new StorageError("Dossier parent invalide", 400, "invalidParent");
  return value;
}
