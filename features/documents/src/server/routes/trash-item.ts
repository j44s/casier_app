import { NextResponse } from "next/server";

import { errorResponse } from "../http";
import { purgeItem } from "../storage";
import { currentViewer } from "../viewer";

type Ctx = { params: Promise<{ id: string }> };

/** DELETE /api/trash/:id → suppression définitive d'un élément de la corbeille. */
export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    return NextResponse.json({ deleted: await purgeItem(id, await currentViewer()) });
  } catch (err) {
    return errorResponse(err);
  }
}
