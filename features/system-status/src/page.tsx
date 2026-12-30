import { notFound } from "next/navigation";

import { SystemStatusTestPage } from "./ui/test/system-status-test-page";

/**
 * Écran de test de l'état du système : disponible uniquement lorsque
 * `NEXT_PUBLIC_SESSION_TEST_TOOLS=true` (même drapeau que les outils de test de session).
 */
export default function Page() {
  if (process.env.NEXT_PUBLIC_SESSION_TEST_TOOLS !== "true") notFound();
  return <SystemStatusTestPage />;
}
