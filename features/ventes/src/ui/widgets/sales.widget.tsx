import { Euro } from "lucide-react";

import { defineWidget } from "@casier/ui/widgets/define-widget";

export default defineWidget({
  icon: Euro,
  service: "ventes",
  min: { w: "1/4", px: 120 },
  load: () => import("./sales-widget").then((m) => ({ default: m.SalesWidget })),
});
