import { Suspense } from "react";

import { MessagerieApp } from "./ui/messagerie-app";

export default function MessageriePage() {
  return (
    <Suspense>
      <MessagerieApp />
    </Suspense>
  );
}
