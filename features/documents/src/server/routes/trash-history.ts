import { NextResponse } from "next/server";

import { errorResponse } from "../http";
import { isDocSpace } from "../../domain/private-folder";
import { listTrashHistory } from "../storage";
import { currentViewer } from "../viewer";

/** GET /api/trash/history?space=… → journal de la corbeille de l'espace (le plus récent d'abord). */
export async function GET(req: Request) {
  try {
    const s = new URL(req.url).searchParams.get("space");
    return NextResponse.json(await listTrashHistory(isDocSpace(s) ? s : "shared", await currentViewer()));
  } catch (err) {
    return errorResponse(err);
  }
}
