import { NextResponse } from "next/server";

import { errorResponse } from "../http";
import { listActivity } from "../storage";
import { currentViewer } from "../viewer";

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/items/:id/activity → activité du fichier, la plus récente d'abord (dépôt reconstitué si besoin). */
export async function GET(_req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    return NextResponse.json(await listActivity(id, await currentViewer()));
  } catch (err) {
    return errorResponse(err);
  }
}
