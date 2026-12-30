import { Building2 } from "lucide-react";

import type { Company } from "@casier/core/companies";
import { cn } from "@casier/ui/lib/utils";

export function CompanyBadge({ company, className }: { company: Company; className?: string }) {
  return (
    <span className={cn("grid shrink-0 place-items-center rounded-lg text-white", company.color, className)}>
      <Building2 className="size-4" />
    </span>
  );
}
