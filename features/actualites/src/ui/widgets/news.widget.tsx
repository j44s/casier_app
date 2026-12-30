import { Newspaper } from "lucide-react";

import { defineWidget } from "@casier/ui/widgets/define-widget";

export default defineWidget({
  icon: Newspaper,
  service: "actualites",
  min: { w: "1/3", px: 120 },
  scrollable: false,
  autoHeight: true,
  load: () => import("./news-widget").then((m) => ({ default: m.NewsWidget })),
});
