import { NextResponse } from "next/server";

import { errorResponse } from "../http";
import { createTier, listTiers } from "../storage";
import { currentViewer } from "../viewer";

/** GET /api/tiers → tous les tiers (clients et fournisseurs) de l'entreprise active. */
export async function GET() {
  try {
    return NextResponse.json(await listTiers(await currentViewer()));
  } catch (err) {
    return errorResponse(err);
  }
}

/** POST /api/tiers → crée un tiers (ou restaure avec son `id` d'origine). */
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as unknown;
    const tier = await createTier(body, await currentViewer());
    return NextResponse.json(tier, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
