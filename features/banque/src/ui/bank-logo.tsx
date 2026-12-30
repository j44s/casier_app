import { cn } from "@casier/ui/lib/utils";

import { bankById, bankInitials } from "../domain/bank";

/** Pastille d'une banque : ses initiales sur sa couleur (pas de logo de marque dans la maquette). */
export function BankLogo({ bankId, className }: { bankId: string; className?: string }) {
  const bank = bankById(bankId);
  return (
    <span
      aria-hidden
      style={{ background: bank?.color ?? "var(--muted-foreground)" }}
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-lg text-[11px] font-bold tracking-wide text-white shadow-sm",
        className,
      )}
    >
      {bankInitials(bank?.name ?? bankId)}
    </span>
  );
}
