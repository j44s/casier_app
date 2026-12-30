import "server-only";

import { NextResponse } from "next/server";

import { TiersStorageError } from "./storage";

export function errorResponse(err: unknown) {
  if (err instanceof TiersStorageError) {
    return NextResponse.json({ error: err.message, ...(err.code ? { code: err.code } : {}) }, { status: err.status });
  }
  console.error(err);
  return NextResponse.json({ error: "Erreur interne du serveur", code: "internal" }, { status: 500 });
}
