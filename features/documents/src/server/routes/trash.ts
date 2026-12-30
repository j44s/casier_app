import { NextResponse } from "next/server";

import { errorResponse } from "../http";
import { isDocSpace } from "../../domain/private-folder";
import { emptyTrash, listTrash } from "../storage";
import { currentViewer } from "../viewer";

const spaceParam = (req: Request) => {
  const s = new URL(req.url).searchParams.get("space");
  return isDocSpace(s) ? s : "shared";
};

/** GET /api/trash?space=shared|private → contenu de la corbeille de l'espace. */
export async function GET(req: Request) {
  try {
    return NextResponse.json(await listTrash(spaceParam(req), await currentViewer()));
  } catch (err) {
    return errorResponse(err);
  }
}

/** DELETE /api/trash?space=… → vide la corbeille de l'espace (suppression définitive). */
export async function DELETE(req: Request) {
  try {
    return NextResponse.json({ purged: await emptyTrash(spaceParam(req), await currentViewer()) });
  } catch (err) {
    return errorResponse(err);
  }
}
