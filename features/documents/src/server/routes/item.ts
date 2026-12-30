import { NextResponse } from "next/server";

import { errorResponse, parseParentId } from "../http";
import { trashItem, updateItem } from "../storage";
import type { ItemPatch } from "../../domain/item";
import { currentViewer } from "../viewer";

type Ctx = { params: Promise<{ id: string }> };

/** PATCH /api/items/:id { name?, parentId?, qualification?, seen? } (qualification vérifiée par storage.updateItem) */
export async function PATCH(req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const body = (await req.json()) as Record<string, unknown>;
    const patch: ItemPatch = {};
    if ("name" in body) patch.name = body.name as string;
    if ("parentId" in body) patch.parentId = parseParentId(body.parentId);
    if ("qualification" in body) patch.qualification = body.qualification as ItemPatch["qualification"];
    if (typeof body.seen === "boolean") patch.seen = body.seen;
    return NextResponse.json(await updateItem(id, patch, await currentViewer()));
  } catch (err) {
    return errorResponse(err);
  }
}

/** DELETE /api/items/:id → mise à la corbeille (restaurable pendant 30 jours). */
export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    return NextResponse.json({ trashed: await trashItem(id, await currentViewer()) });
  } catch (err) {
    return errorResponse(err);
  }
}
