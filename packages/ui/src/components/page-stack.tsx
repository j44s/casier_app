import type * as React from "react";

import { cn } from "../lib/utils";

/**
 * Conteneur de contenu commun à toutes les pages de l'application :
 * empile ses enfants verticalement avec un espacement régulier.
 */
export function PageStack({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex min-w-0 flex-1 flex-col gap-6 px-4 pb-16 sm:px-6 lg:px-10", className)} {...props} />;
}
