import { Landmark } from "lucide-react";

import { defineWidget } from "@casier/ui/widgets/define-widget";

export default defineWidget({
  icon: Landmark,
  service: "banque",
  min: { w: "1/4", px: 120 },
  load: () => import("./bank-accounts-widget").then((m) => ({ default: m.BankAccountsWidget })),
});
