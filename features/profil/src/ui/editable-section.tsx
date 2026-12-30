"use client";

import { Check, Pencil } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import type { Profile } from "@casier/account/lib/profile-store";
import { Button } from "@casier/ui/components/button";
import { Input } from "@casier/ui/components/input";
import { Label } from "@casier/ui/components/label";
import { cn } from "@casier/ui/lib/utils";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { Section } from "./section";

type EditableKey = "firstName" | "lastName" | "jobTitle" | "email" | "phone";
type FieldDef = {
  key: EditableKey;
  label: string;
  required?: boolean;
  type?: string;
  autoComplete?: string;
  hint?: string;
  validate?: (v: string) => string | undefined;
};

/** Section en lecture, qui passe en édition sur place avec « Modifier ». */
export function EditableSection({
  title,
  description,
  view,
  fields,
  profile,
  onSave,
}: {
  title: string;
  description: string;
  view: { label: string; value: string }[];
  fields: FieldDef[];
  profile: Profile;
  onSave: (patch: Partial<Profile>, before: Profile) => void;
}) {
  const { t } = useTranslation(["profil", "common"]);
  const [editing, setEditing] = useState(false);
  const [values, setValues] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const start = () => {
    setValues(Object.fromEntries(fields.map((f) => [f.key, profile[f.key]])));
    setSubmitted(false);
    setEditing(true);
  };
  const errorOf = (f: FieldDef) => {
    const v = (values[f.key] ?? "").trim();
    if (f.required && !v) return t("fields.required", { label: f.label });
    return f.validate?.(v);
  };
  const errors = Object.fromEntries(fields.map((f) => [f.key, errorOf(f)]));
  const hasErrors = Object.values(errors).some(Boolean);
  const changed = fields.some((f) => (values[f.key] ?? "").trim() !== profile[f.key]);

  return (
    <Section
      title={title}
      description={description}
      action={
        !editing && (
          <Button variant="outline" size="sm" onClick={start}>
            <Pencil /> {t("common:actions.edit")}
          </Button>
        )
      }
    >
      {editing ? (
        <form
          noValidate
          className="grid gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            setSubmitted(true);
            if (hasErrors) return;
            const patch = Object.fromEntries(fields.map((f) => [f.key, values[f.key].trim()])) as Partial<Profile>;
            onSave(patch, profile);
            setEditing(false);
            toast.success(t("editable.saved", { section: title }));
          }}
          onKeyDown={(e) => {
            // Échap ferme l'édition, seulement si la touche vient du formulaire.
            if (e.key === "Escape" && e.currentTarget.contains(e.target as Node)) setEditing(false);
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map((f, i) => {
              const error = submitted && errors[f.key];
              const id = `profile-${f.key}`;
              return (
                <div key={f.key} className="grid content-start gap-2">
                  <Label htmlFor={id}>
                    {f.label}
                    {f.required && <span className="text-destructive">*</span>}
                  </Label>
                  <Input
                    id={id}
                    type={f.type ?? "text"}
                    autoComplete={f.autoComplete}
                    autoFocus={i === 0}
                    value={values[f.key] ?? ""}
                    maxLength={120}
                    onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
                    aria-invalid={Boolean(error)}
                  />
                  {error ? (
                    <p className="text-destructive text-sm">{error}</p>
                  ) : (
                    f.hint && <p className="text-muted-foreground text-xs">{f.hint}</p>
                  )}
                </div>
              );
            })}
          </div>
          <div className="flex justify-end gap-2 border-t pt-4">
            <Button type="button" variant="ghost" onClick={() => setEditing(false)}>
              {t("common:actions.cancel")}
            </Button>
            <Button type="submit" disabled={!changed || (submitted && hasErrors)}>
              <Check /> {t("common:actions.save")}
            </Button>
          </div>
        </form>
      ) : (
        <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
          {view.map((v) => (
            <div key={v.label} className="grid min-w-0 gap-0.5">
              <dt className="text-muted-foreground text-xs font-medium tracking-wide uppercase">{v.label}</dt>
              <dd
                className={cn("truncate text-sm font-medium", !v.value && "text-muted-foreground font-normal italic")}
              >
                {v.value || t("common:states.notProvided")}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </Section>
  );
}
