import { Sparkles } from "lucide-react";

import { defineWidget } from "@casier/ui/widgets/define-widget";

export default defineWidget({
  icon: Sparkles,
  service: null,
  min: { w: "1/4", px: 120 },
  load: () => import("./releases-widget").then((m) => ({ default: m.ReleasesWidget })),
});
