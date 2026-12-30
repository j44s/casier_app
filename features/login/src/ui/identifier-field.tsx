import type * as React from "react";

import { Input } from "@casier/ui/components/input";
import { Label } from "@casier/ui/components/label";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

type IdentifierFieldProps = {
  id: string;
  value: string;
  onChange: (value: string) => void;
  showError: boolean;
  onBlur: () => void;
  inputRef?: React.Ref<HTMLInputElement>;
};

/** Champ « adresse e-mail ou identifiant », partagé entre la connexion et le mot de passe oublié. */
export function IdentifierField({ id, value, onChange, showError, onBlur, inputRef }: IdentifierFieldProps) {
  const { t } = useTranslation("login");
  const errorId = `${id}-error`;
  return (
    <>
      <Label htmlFor={id}>{t("identifier.label")}</Label>
      <Input
        ref={inputRef}
        id={id}
        type="text"
        inputMode="email"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        placeholder={t("identifier.placeholder")}
        required
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        aria-invalid={showError || undefined}
        aria-describedby={showError ? errorId : undefined}
      />
      {showError && (
        <p id={errorId} role="alert" className="text-destructive animate-in fade-in-0 text-xs">
          {t("identifier.error")}
        </p>
      )}
    </>
  );
}
