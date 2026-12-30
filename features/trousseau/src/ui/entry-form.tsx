"use client";

import { Building2, Eye, EyeOff, Sparkles, Users } from "lucide-react";
import { useState } from "react";

import { Button } from "@casier/ui/components/button";
import { Input } from "@casier/ui/components/input";
import { Textarea } from "@casier/ui/components/textarea";
import { FormField } from "@casier/ui/custom/edit-sheet";
import { SwitchField } from "@casier/ui/custom/switch-field";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { generatePassword, isValidUrl } from "../domain/password";
import { type EntryDraft, LIMITS } from "../domain/entry";
import { Counter, StrengthMeter } from "./vault-parts";

/** Cadre d'une ligne de partage, surligné quand le partage est actif. */
const SHARE_ROW = "hover:bg-muted/40 rounded-xl border p-3 transition-colors";
const SHARE_ROW_ON = "border-primary/30 bg-primary/5";

export const EMPTY_DRAFT: EntryDraft = {
  site: "",
  url: "",
  login: "",
  password: "",
  comment: "",
  shareOwners: true,
  shareFirm: true,
};

/** Formulaire d'ajout et de modification, affiché dans le panneau latéral. */
export function EntryForm({
  id,
  initial,
  firmName,
  onSubmit,
}: {
  id: string;
  initial: EntryDraft;
  firmName: string;
  onSubmit: (draft: EntryDraft) => void;
}) {
  const { t } = useTranslation("trousseau");
  const [draft, setDraft] = useState(initial);
  const [reveal, setReveal] = useState(false);
  const [touched, setTouched] = useState(false);
  const set = <K extends keyof EntryDraft>(key: K, value: EntryDraft[K]) => setDraft((d) => ({ ...d, [key]: value }));

  const errors = {
    site: !draft.site.trim() ? t("form.errors.site") : null,
    url: !isValidUrl(draft.url.trim()) ? t("form.errors.url") : null,
    password: !draft.password ? t("form.errors.password") : null,
  };
  const show = (k: keyof typeof errors) => (touched ? (errors[k] ?? undefined) : undefined);

  return (
    <form
      id={id}
      noValidate
      className="grid gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        setTouched(true);
        if (Object.values(errors).some(Boolean)) {
          const first = (["site", "url", "password"] as const).find((k) => errors[k]);
          document.getElementById(`${id}-${first}`)?.focus();
          return;
        }
        onSubmit({ ...draft, site: draft.site.trim(), url: draft.url.trim(), login: draft.login.trim() });
      }}
    >
      <p className="text-muted-foreground text-xs">{t("form.required")}</p>

      <Section title={t("form.site")}>
        <FormField
          id={`${id}-site`}
          label={t("form.siteName")}
          error={show("site")}
          aside={<Counter value={draft.site} max={LIMITS.site} />}
        >
          <Input
            id={`${id}-site`}
            value={draft.site}
            maxLength={LIMITS.site}
            onChange={(e) => set("site", e.target.value)}
            placeholder={t("form.sitePlaceholder")}
            aria-invalid={Boolean(show("site")) || undefined}
            autoFocus
          />
        </FormField>
        <FormField id={`${id}-url`} label={t("fields.url")} error={show("url")}>
          <Input
            id={`${id}-url`}
            value={draft.url}
            onChange={(e) => set("url", e.target.value)}
            placeholder={t("form.urlPlaceholder")}
            inputMode="url"
            aria-invalid={Boolean(show("url")) || undefined}
          />
        </FormField>
      </Section>

      <Section title={t("form.account")}>
        <FormField
          id={`${id}-login`}
          label={t("fields.login")}
          aside={<Counter value={draft.login} max={LIMITS.login} />}
        >
          <Input
            id={`${id}-login`}
            value={draft.login}
            maxLength={LIMITS.login}
            onChange={(e) => set("login", e.target.value)}
            placeholder={t("form.loginPlaceholder")}
            autoComplete="off"
          />
        </FormField>
        <FormField
          id={`${id}-password`}
          label={t("form.password")}
          error={show("password")}
          aside={<Counter value={draft.password} max={LIMITS.password} />}
        >
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Input
                id={`${id}-password`}
                value={draft.password}
                maxLength={LIMITS.password}
                onChange={(e) => set("password", e.target.value)}
                type={reveal ? "text" : "password"}
                placeholder={t("form.passwordPlaceholder")}
                autoComplete="new-password"
                className="pr-10 font-mono"
                aria-invalid={Boolean(show("password")) || undefined}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="absolute top-1/2 right-1 -translate-y-1/2"
                onClick={() => setReveal((r) => !r)}
                aria-label={reveal ? t("fields.hidePassword") : t("fields.showPassword")}
              >
                {reveal ? <EyeOff /> : <Eye />}
              </Button>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                set("password", generatePassword());
                setReveal(true);
              }}
            >
              <Sparkles /> {t("form.generate")}
            </Button>
          </div>
          <div className="mt-2">
            <StrengthMeter password={draft.password} />
          </div>
        </FormField>
        <FormField
          id={`${id}-comment`}
          label={t("fields.comment")}
          aside={<Counter value={draft.comment} max={LIMITS.comment} />}
        >
          <Textarea
            id={`${id}-comment`}
            value={draft.comment}
            maxLength={LIMITS.comment}
            onChange={(e) => set("comment", e.target.value)}
            placeholder={t("form.commentPlaceholder")}
            rows={3}
          />
        </FormField>
      </Section>

      <Section title={t("form.access")}>
        <SwitchField
          side="end"
          icon={Users}
          label={t("share.owners")}
          description={t("form.ownersText")}
          checked={draft.shareOwners}
          onCheckedChange={(on) => set("shareOwners", on)}
          className={cn(SHARE_ROW, draft.shareOwners && SHARE_ROW_ON)}
        />
        <SwitchField
          side="end"
          icon={Building2}
          label={t("share.firmWith", { firm: firmName })}
          description={t("form.firmText")}
          checked={draft.shareFirm}
          onCheckedChange={(on) => set("shareFirm", on)}
          className={cn(SHARE_ROW, draft.shareFirm && SHARE_ROW_ON)}
        />
      </Section>
    </form>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="grid gap-4">
      <legend className="text-muted-foreground mb-3 text-xs font-semibold tracking-wide uppercase">{title}</legend>
      {children}
    </fieldset>
  );
}
