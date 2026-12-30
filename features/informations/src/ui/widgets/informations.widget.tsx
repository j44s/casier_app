import { Megaphone, ShieldAlert } from "lucide-react";

import { defineWidget } from "@casier/ui/widgets/define-widget";

export default defineWidget([
  {
    id: "banner",
    icon: Megaphone,
    service: null,
    min: { w: "1/3", px: 120 },
    firstVisit: { order: 1, w: 1 },
    load: () => import("./banner-widget").then((m) => ({ default: m.BannerWidget })),
  },
  {
    id: "security",
    icon: ShieldAlert,
    service: null,
    min: { w: "1/4", px: 120 },
    scrollable: false,
    autoHeight: true,
    firstVisit: { order: 2, w: 1 },
    load: () => import("./security-widget").then((m) => ({ default: m.SecurityWidget })),
  },
]);
