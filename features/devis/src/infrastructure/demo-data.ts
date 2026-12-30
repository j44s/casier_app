/**
 * Devis de démonstration, datés par rapport au jour du premier chargement. Les clients sont ceux de la démonstration
 * de `@casier/tiers` (mêmes identifiants).
 */
import { addDays, localDay } from "@casier/core/dates";

import type { Quote } from "../domain/quote";

export function demoQuotes(now: Date): Quote[] {
  const today = localDay(now);
  const day = (offset: number) => addDays(today, offset);
  const sent = (offset: number) => `${day(offset)}T10:00:00.000Z`;
  const year = now.getFullYear();
  return [
    {
      id: "dev-1",
      number: `D-${year}-001`,
      clientId: "cli-atelier-morel",
      issuedOn: day(-62),
      validUntil: day(-32),
      grossCents: 117600,
      status: "accepted",
      sentAt: sent(-62),
    },
    {
      id: "dev-2",
      number: `D-${year}-002`,
      clientId: "cli-studio-azur",
      issuedOn: day(-45),
      validUntil: day(-15),
      grossCents: 360000,
      status: "pending",
      sentAt: sent(-45),
    },
    {
      id: "dev-3",
      number: `D-${year}-003`,
      clientId: "cli-boulangerie-lenoir",
      issuedOn: day(-20),
      validUntil: day(10),
      grossCents: 54000,
      status: "refused",
      sentAt: sent(-20),
    },
    {
      id: "dev-4",
      number: `D-${year}-004`,
      clientId: "cli-association-les-voiles",
      issuedOn: day(-6),
      validUntil: day(24),
      grossCents: 189000,
      status: "pending",
      sentAt: sent(-6),
    },
    {
      id: "dev-5",
      number: `D-${year}-005`,
      clientId: "cli-martin-durand",
      issuedOn: day(-2),
      validUntil: day(28),
      grossCents: 29880,
      status: "pending",
      sentAt: null,
    },
    {
      id: "dev-6",
      number: "",
      clientId: "cli-atelier-morel",
      issuedOn: day(0),
      validUntil: day(30),
      grossCents: 72000,
      status: "draft",
      sentAt: null,
    },
  ];
}
