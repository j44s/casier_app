import { FileCheck2 } from "lucide-react";

import { defineWidget } from "@casier/ui/widgets/define-widget";

export default defineWidget({
  icon: FileCheck2,
  service: "livrables",
  min: { w: "1/4", px: 120 },
  load: () => import("./deliverables-to-validate-widget").then((m) => ({ default: m.DeliverablesToValidateWidget })),
});
