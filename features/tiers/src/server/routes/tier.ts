import { NextResponse } from "next/server";

import { errorResponse } from "../http";
import { deleteTier, getTier, updateTier } from "../storage";
import { currentViewer } from "../viewer";

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/tiers/:id → fiche d'un tiers. */
export async function GET(_req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    return NextResponse.json(await getTier(id, await currentViewer()));
  } catch (err) {
    return errorResponse(err);
  }
}

/** PATCH /api/tiers/:id → modifie un tiers. */
export async function PATCH(req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const body = (await req.json()) as unknown;
    return NextResponse.json(await updateTier(id, body, await currentViewer()));
  } catch (err) {
    return errorResponse(err);
  }
}

/** DELETE /api/tiers/:id → supprime un tiers. */
export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    await deleteTier(id, await currentViewer());
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
