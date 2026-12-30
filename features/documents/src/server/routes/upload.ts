import { NextResponse } from "next/server";

import { errorResponse, parseParentId } from "../http";
import { isDocSpace } from "../../domain/private-folder";
import { saveUpload } from "../storage";
import { currentViewer } from "../viewer";

/** POST /api/upload (multipart : file, parentId, space) → un fichier par requête (`space` : espace visé sans dossier). */
export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Aucun fichier reçu", code: "noFile" }, { status: 400 });
    }
    const item = await saveUpload(
      file,
      parseParentId(form.get("parentId")),
      isDocSpace(form.get("space")) ? (form.get("space") as "shared" | "private") : "shared",
      await currentViewer(),
    );
    return NextResponse.json(item, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
