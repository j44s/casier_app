/**
 * Factures de démonstration, datées par rapport au jour du premier chargement. Les clients sont ceux de la
 * démonstration de `@casier/tiers` (mêmes identifiants).
 */
import { addDays, localDay } from "@casier/core/dates";

import type { Invoice } from "../domain/invoice";

export function demoInvoices(now: Date): Invoice[] {
  const today = localDay(now);
  const day = (offset: number) => addDays(today, offset);
  const sent = (offset: number) => `${day(offset)}T09:30:00.000Z`;
  const year = now.getFullYear();
  const invoice = (
    n: number,
    clientId: string,
    offset: number,
    grossCents: number,
    status: Invoice["status"],
    extra: Partial<Invoice> = {},
  ): Invoice => ({
    id: `fac-${n}`,
    kind: "invoice",
    number: status === "draft" ? "" : `F-${year}-${String(n).padStart(3, "0")}`,
    clientId,
    issuedOn: day(offset),
    grossCents,
    status,
    sentAt: status === "draft" ? null : sent(offset),
    paidOn: status === "paid" ? day(offset + 21) : null,
    ...extra,
  });
  return [
    invoice(1, "cli-atelier-morel", -150, 117600, "paid"),
    invoice(2, "cli-studio-azur", -120, 432000, "paid"),
    invoice(3, "cli-boulangerie-lenoir", -95, 54000, "refused"),
    invoice(4, "cli-association-les-voiles", -70, 189000, "paid"),
    invoice(5, "cli-atelier-morel", -40, 124800, "pending"),
    invoice(6, "cli-studio-azur", -32, 360000, "pending"),
    invoice(7, "cli-martin-durand", -18, 29880, "pending", { sentAt: null }),
    invoice(8, "cli-boulangerie-lenoir", -9, 8640, "pending"),
    invoice(9, "cli-association-les-voiles", -3, 64800, "pending"),
    invoice(10, "cli-atelier-morel", 0, 72000, "draft"),
    {
      id: "fac-av-1",
      kind: "credit",
      number: `AV-${year}-001`,
      clientId: "cli-studio-azur",
      issuedOn: day(-110),
      grossCents: 72000,
      status: "paid",
      sentAt: sent(-110),
      paidOn: day(-110),
    },
  ];
}
