"use client";

import { useForm } from "@tanstack/react-form";
import { useCallback } from "react";

import { Button } from "@casier/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@casier/ui/components/dialog";
import { Input } from "@casier/ui/components/input";
import { Label } from "@casier/ui/components/label";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { isDuplicateName } from "../domain/tree";
import { useDocumentLabels } from "./use-labels";

const MAX_NAME = 255;

/** Erreur d'un nom de fichier ou de dossier (clé de `nameDialog.errors`), `undefined` s'il est valide. */
function nameErrorKey(value: string): "required" | "tooLong" | "slash" | "invalid" | undefined {
  const v = value.trim();
  if (!v) return "required";
  if (v.length > MAX_NAME) return "tooLong";
  if (/[\\/]/.test(v)) return "slash";
  if (v === "." || v === "..") return "invalid";
  return undefined;
}

/** Message d'erreur d'un nom, dans la langue du profil. */
export function useNameError() {
  const { t } = useTranslation(["documents", "common"]);
  return useCallback(
    (value: string): string | undefined => {
      const key = nameErrorKey(value);
      return key && t(`nameDialog.errors.${key}`, { max: MAX_NAME });
    },
    [t],
  );
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  submitLabel: string;
  initialName: string;
  /** Noms déjà pris par les autres éléments du même dossier. */
  takenNames?: string[];
  /** Doit lever une erreur si l'enregistrement échoue (le dialogue reste ouvert). */
  onSubmit: (name: string) => Promise<unknown>;
}

/** Dialogue « Nouveau dossier » / « Renommer », basé sur TanStack Form. */
export function NameDialog(props: Props) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="sm:max-w-md">
        {/* Monté uniquement à l'ouverture : le formulaire repart de initialName à chaque fois. */}
        {props.open && <NameForm {...props} />}
      </DialogContent>
    </Dialog>
  );
}

function NameForm({ title, description, submitLabel, initialName, takenNames = [], onSubmit, onOpenChange }: Props) {
  const { t } = useTranslation(["documents", "common"]);
  const nameError = useNameError();
  const labels = useDocumentLabels();
  const check = (value: string) =>
    nameError(value) ?? (isDuplicateName(value, takenNames) ? labels.duplicateName(value) : undefined);
  const form = useForm({
    defaultValues: { name: initialName },
    onSubmit: async ({ value }) => {
      try {
        await onSubmit(value.name.trim());
        onOpenChange(false);
      } catch {
        /* l'erreur est déjà affichée par la mutation */
      }
    },
  });

  // Sélectionne le nom sans l'extension, comme dans un explorateur de fichiers.
  const selectBase = (el: HTMLInputElement | null) => {
    if (!el) return;
    requestAnimationFrame(() => {
      el.focus();
      const dot = el.value.lastIndexOf(".");
      el.setSelectionRange(0, dot > 0 ? dot : el.value.length);
    });
  };

  return (
    <form
      noValidate
      className="grid gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void form.handleSubmit();
      }}
    >
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        {description && <DialogDescription>{description}</DialogDescription>}
      </DialogHeader>

      <form.Field
        name="name"
        validators={{
          onChange: ({ value }) => check(value),
          onSubmit: ({ value }) => check(value),
        }}
      >
        {(field) => {
          const error = field.state.meta.errors[0];
          return (
            <div className="grid gap-2">
              <Label htmlFor={field.name}>{t("nameDialog.name")}</Label>
              <Input
                ref={selectBase}
                id={field.name}
                name={field.name}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? `${field.name}-error` : undefined}
                autoComplete="off"
                className="h-11"
              />
              {error && (
                <p id={`${field.name}-error`} className="text-destructive text-sm">
                  {String(error)}
                </p>
              )}
            </div>
          );
        }}
      </form.Field>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
          {t("common:actions.cancel")}
        </Button>
        <form.Subscribe selector={(s) => [s.canSubmit, s.isSubmitting] as const}>
          {([canSubmit, isSubmitting]) => (
            <Button type="submit" disabled={!canSubmit || isSubmitting}>
              {isSubmitting ? t("nameDialog.saving") : submitLabel}
            </Button>
          )}
        </form.Subscribe>
      </DialogFooter>
    </form>
  );
}
