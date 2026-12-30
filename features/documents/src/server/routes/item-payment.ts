import { NextResponse } from "next/server";

import { errorResponse } from "../http";
import { addPayment } from "../storage";
import { currentViewer } from "../viewer";

type Ctx = { params: Promise<{ id: string }> };

/** POST /api/items/:id/payments { date, amount, means, via, comment? } → la facture à jour. */
export async function POST(req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    return NextResponse.json(await addPayment(id, await req.json(), await currentViewer()));
  } catch (err) {
    return errorResponse(err);
  }
}
