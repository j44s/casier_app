import { NextResponse } from "next/server";

import { errorResponse } from "../http";
import { restoreItem } from "../storage";
import { currentViewer } from "../viewer";

type Ctx = { params: Promise<{ id: string }> };

/** POST /api/trash/:id/restore → remet l'élément à sa place (ou recrée son chemin, ou « Documents à classer »). */
export async function POST(_req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    return NextResponse.json(await restoreItem(id, await currentViewer()));
  } catch (err) {
    return errorResponse(err);
  }
}
