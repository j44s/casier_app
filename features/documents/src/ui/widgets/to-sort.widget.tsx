import { FilePen } from "lucide-react";

import { defineWidget } from "@casier/ui/widgets/define-widget";

export default defineWidget({
  icon: FilePen,
  service: "documents",
  min: { w: "1/4", px: 120 },
  load: () => import("./to-sort-widget").then((m) => ({ default: m.ToSortWidget })),
});
