"use client";

import { formatIban, normalizeIban } from "@casier/core/iban";
import { Input } from "@casier/ui/components/input";

/** Saisie d'un IBAN, affiché par groupes de quatre caractères pendant la frappe. */
export function IbanInput({
  id,
  value,
  onChange,
  invalid,
}: {
  id: string;
  value: string;
  onChange: (iban: string) => void;
  invalid?: boolean;
}) {
  return (
    <Input
      id={id}
      value={formatIban(value)}
      onChange={(e) => onChange(normalizeIban(e.target.value).slice(0, 34))}
      placeholder="FR76 0000 0000 0000 0000 0000 000"
      autoComplete="off"
      spellCheck={false}
      aria-invalid={invalid || undefined}
      className="font-mono tracking-wide uppercase"
    />
  );
}
