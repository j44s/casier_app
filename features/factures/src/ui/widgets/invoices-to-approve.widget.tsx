import { BadgeCheck } from "lucide-react";

import { defineWidget } from "@casier/ui/widgets/define-widget";

export default defineWidget({
  icon: BadgeCheck,
  service: "factures",
  min: { w: "1/4", px: 120 },
  load: () => import("./invoices-to-approve-widget").then((m) => ({ default: m.InvoicesToApproveWidget })),
});
