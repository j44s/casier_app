import { Calculator } from "lucide-react";

import { defineWidget } from "@casier/ui/widgets/define-widget";

export default defineWidget({
  icon: Calculator,
  service: "journal-caisse",
  min: { w: "1/4", px: 120 },
  scrollable: false,
  load: () => import("./cash-journal-widget").then((m) => ({ default: m.CashJournalWidget })),
});
