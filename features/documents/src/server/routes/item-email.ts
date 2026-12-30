import { NextResponse } from "next/server";

import { errorResponse } from "../http";
import { sendEmail } from "../storage";
import { currentViewer } from "../viewer";

type Ctx = { params: Promise<{ id: string }> };

/** POST /api/items/:id/email { to, subject, message, attachment } → envoi simulé, renvoie l'activité créée. */
export async function POST(req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    return NextResponse.json(await sendEmail(id, await req.json(), await currentViewer()));
  } catch (err) {
    return errorResponse(err);
  }
}
