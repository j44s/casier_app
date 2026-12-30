import { NextResponse } from "next/server";

import { errorResponse, parseParentId } from "../http";
import { isDocSpace } from "../../domain/private-folder";
import { createFolder, listItems } from "../storage";
import { currentViewer } from "../viewer";

/** GET /api/items → tous les éléments visibles par le compte connecté (le tri et le filtrage se font côté client). */
export async function GET() {
  try {
    return NextResponse.json(await listItems(await currentViewer()));
  } catch (err) {
    return errorResponse(err);
  }
}

/** POST /api/items { name, parentId, folderType?, space?, tierId? } → crée un dossier (`space` : espace visé à la racine). */
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      name?: unknown;
      parentId?: unknown;
      folderType?: unknown;
      space?: unknown;
      tierId?: unknown;
    };
    const item = await createFolder(
      body.name,
      parseParentId(body.parentId),
      body.folderType,
      isDocSpace(body.space) ? body.space : "shared",
      await currentViewer(),
      body.tierId,
    );
    return NextResponse.json(item, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
