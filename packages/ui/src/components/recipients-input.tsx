"use client";

import { X } from "lucide-react";
import { useRef, useState } from "react";
import type * as React from "react";

import { isValidEmail } from "@casier/core/validation";
import { useTranslation } from "../hooks/use-i18n";
import { cn } from "../lib/utils";

export type RecipientSuggestion = { name: string; email: string };

/**
 * Champ « destinataires » : chaque adresse validée (Entrée, virgule, point-virgule, espace, tabulation ou sortie du
 * champ) devient une pastille ; Retour arrière retire la dernière. `suggestions` : carnet d'adresses proposé pendant la
 * saisie (4 au plus). Utilisé par l'assistance et l'envoi d'un document par email.
 */
export function RecipientsInput({
  id,
  value,
  onChange,
  invalid = false,
  suggestions: book = [],
}: {
  id: string;
  value: string[];
  onChange: (emails: string[]) => void;
  invalid?: boolean;
  suggestions?: readonly RecipientSuggestion[];
}) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const query = draft.trim().toLowerCase();
  const suggestions = book
    .filter(
      (c) =>
        !value.includes(c.email) &&
        (query === "" || c.email.toLowerCase().includes(query) || c.name.toLowerCase().includes(query)),
    )
    .slice(0, 4);

  const add = (raw: string) => {
    const email = raw.trim().replace(/[,;]$/, "").toLowerCase();
    if (!email) return;
    if (!isValidEmail(email)) {
      setError(t("recipients.invalid", { email }));
      return;
    }
    if (!value.includes(email)) onChange([...value, email]);
    setDraft("");
    setError(null);
    inputRef.current?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === "," || e.key === ";" || e.key === " " || e.key === "Tab") {
      if (draft.trim() === "") return;
      e.preventDefault();
      add(draft);
    } else if (e.key === "Backspace" && draft === "" && value.length > 0) {
      onChange(value.slice(0, -1));
    }
  };

  return (
    <div className="relative">
      <div
        onClick={() => inputRef.current?.focus()}
        className={cn(
          "border-input dark:bg-input/30 flex min-h-10 w-full cursor-text flex-wrap items-center gap-1.5 rounded-md border px-2 py-1.5 shadow-xs transition-[color,box-shadow]",
          "focus-within:border-ring focus-within:ring-ring/50 focus-within:ring-3",
          (invalid || error) && "border-destructive ring-destructive/20 ring-3",
        )}
      >
        {value.map((email) => (
          <span
            key={email}
            className="bg-primary/10 text-primary animate-in fade-in-0 zoom-in-90 flex items-center gap-1 rounded-full py-0.5 pr-1 pl-2.5 text-xs font-medium"
          >
            {email}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChange(value.filter((v) => v !== email));
              }}
              className="hover:bg-primary/15 grid size-4 place-items-center rounded-full"
              aria-label={t("recipients.remove", { email })}
            >
              <X className="size-3" />
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          id={id}
          type="text"
          inputMode="email"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            setError(null);
          }}
          onKeyDown={onKeyDown}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            if (draft.trim()) add(draft);
          }}
          placeholder={value.length === 0 ? t("recipients.placeholder") : ""}
          className="placeholder:text-muted-foreground min-w-32 flex-1 bg-transparent px-1 text-sm outline-none"
          aria-invalid={invalid || Boolean(error) || undefined}
        />
      </div>

      {focused && suggestions.length > 0 && (
        <ul
          role="listbox"
          aria-label={t("recipients.suggestions")}
          className="bg-popover text-popover-foreground animate-in fade-in-0 zoom-in-95 absolute inset-x-0 top-full z-10 mt-1 rounded-md p-1 shadow-md ring-1 ring-foreground/10"
        >
          {suggestions.map((c) => (
            <li key={c.email} role="option" aria-selected={false}>
              <button
                type="button"
                // mousedown pour passer avant le blur du champ
                onMouseDown={(e) => {
                  e.preventDefault();
                  add(c.email);
                }}
                className="hover:bg-accent flex w-full items-center gap-2.5 rounded-sm px-2 py-1.5 text-left text-sm"
              >
                <span className="bg-muted grid size-7 shrink-0 place-items-center rounded-full text-[11px] font-semibold">
                  {c.name
                    .split(" ")
                    .map((w) => w[0])
                    .join("")
                    .slice(0, 2)}
                </span>
                <span className="grid min-w-0 leading-tight">
                  <span className="truncate font-medium">{c.name}</span>
                  <span className="text-muted-foreground truncate text-xs">{c.email}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {error && (
        <p role="alert" className="text-destructive animate-in fade-in-0 mt-1.5 text-xs">
          {error}
        </p>
      )}
    </div>
  );
}
