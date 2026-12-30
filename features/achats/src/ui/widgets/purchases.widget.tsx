import { ShoppingCart } from "lucide-react";

import { defineWidget } from "@casier/ui/widgets/define-widget";

export default defineWidget({
  icon: ShoppingCart,
  service: "achats",
  min: { w: "1/4", px: 120 },
  load: () => import("./purchases-widget").then((m) => ({ default: m.PurchasesWidget })),
});
