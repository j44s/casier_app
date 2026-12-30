import { NextResponse } from "next/server";

import { errorResponse } from "../http";
import { splitPdf } from "../storage";
import { currentViewer } from "../viewer";

type Ctx = { params: Promise<{ id: string }> };

/** POST /api/items/:id/split { plan: { page, rotation }[][] } → { created, trashed } */
export async function POST(req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const body = (await req.json()) as { plan?: unknown };
    return NextResponse.json(await splitPdf(id, body.plan, await currentViewer()));
  } catch (err) {
    return errorResponse(err);
  }
}
