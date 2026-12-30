"use client";

import { Check, Copy } from "lucide-react";

import { Button } from "../components/button";
import { useCopy } from "../hooks/use-copy";

/**
 * Bouton icône qui copie `value` (désactivé si elle est vide), avec une coche le temps de confirmer. `label` : nom
 * accessible et infobulle (« Copier l’IBAN ») ; `message` : texte du toast de réussite. Le clic ne remonte pas à la
 * ligne qui le contient.
 */
export function CopyButton({
  value,
  label,
  message,
  className,
}: {
  value: string;
  label: string;
  message?: string;
  className?: string;
}) {
  const { copied, copy } = useCopy();
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      className={className}
      disabled={!value}
      aria-label={label}
      title={label}
      onClick={(e) => {
        e.stopPropagation();
        void copy(value, message);
      }}
    >
      {copied ? <Check className="text-emerald-600" /> : <Copy />}
    </Button>
  );
}
