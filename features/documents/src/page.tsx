import { Suspense } from "react";

import { CasierApp } from "./ui/casier-app";

export default function DocumentsPage() {
  return (
    <Suspense>
      <CasierApp />
    </Suspense>
  );
}
