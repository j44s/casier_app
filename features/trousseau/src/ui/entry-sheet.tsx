"use client";

import { AlertTriangle, Building2, ExternalLink, Eye, EyeOff, Pencil, Trash2, User, Users } from "lucide-react";
import { useState } from "react";

import { Badge } from "@casier/ui/components/badge";
import { Button } from "@casier/ui/components/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@casier/ui/components/sheet";
import { formatFull } from "@casier/core/dates";
import { CopyButton } from "@casier/ui/custom/copy-button";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";

import { domainOf, hrefOf, isWeak } from "../domain/password";
import type { EntryDraft, VaultEntry } from "../domain/entry";
import { EMPTY_DRAFT, EntryForm } from "./entry-form";
import { SiteAvatar, StrengthMeter } from "./vault-parts";

export type SheetState =
  | { kind: "view"; entry: VaultEntry }
  | { kind: "edit"; entry: VaultEntry }
  | { kind: "create" }
  | null;

const FORM_ID = "trousseau-entry";

/** Panneau latéral : fiche d'un mot de passe, ou formulaire d'ajout / de modification. */
export function EntrySheet({
  state,
  onStateChange,
  reused,
  firmName,
  onCreate,
  onUpdate,
  onDelete,
}: {
  state: SheetState;
  onStateChange: (state: SheetState) => void;
  reused: Set<string>;
  firmName: string;
  onCreate: (draft: EntryDraft) => void;
  onUpdate: (entry: VaultEntry, draft: EntryDraft) => void;
  onDelete: (entry: VaultEntry) => void;
}) {
  const { t } = useTranslation(["trousseau", "common"]);
  // Garde le dernier contenu pendant l'animation de fermeture.
  const [shown, setShown] = useState(state);
  if (state && state !== shown) setShown(state);
  const s = state ?? shown;

  return (
    <Sheet open={state !== null} onOpenChange={(open) => !open && onStateChange(null)}>
      <SheetContent side="right" className="w-full gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl">
        {s?.kind === "view" ? (
          <EntryView
            entry={s.entry}
            reused={reused.has(s.entry.id)}
            firmName={firmName}
            onEdit={() => onStateChange({ kind: "edit", entry: s.entry })}
            onDelete={() => onDelete(s.entry)}
          />
        ) : s ? (
          <>
            <SheetHeader className="border-b px-6 py-5 pr-12">
              <SheetTitle className="text-xl font-semibold">
                {s.kind === "create" ? t("sheet.createTitle") : t("sheet.editTitle", { site: s.entry.site })}
              </SheetTitle>
              <SheetDescription>{s.kind === "create" ? t("sheet.createText") : t("sheet.editText")}</SheetDescription>
            </SheetHeader>
            <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
              <EntryForm
                key={s.kind === "edit" ? s.entry.id : "create"}
                id={FORM_ID}
                firmName={firmName}
                initial={s.kind === "edit" ? toDraft(s.entry) : EMPTY_DRAFT}
                onSubmit={(draft) => (s.kind === "edit" ? onUpdate(s.entry, draft) : onCreate(draft))}
              />
            </div>
            <SheetFooter className="flex-row justify-end gap-2 border-t px-6 py-4">
              <Button
                variant="ghost"
                onClick={() => onStateChange(s.kind === "edit" ? { kind: "view", entry: s.entry } : null)}
              >
                {t("common:actions.cancel")}
              </Button>
              <Button type="submit" form={FORM_ID}>
                {s.kind === "create" ? t("sheet.submitCreate") : t("common:actions.save")}
              </Button>
            </SheetFooter>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

const toDraft = ({ site, url, login, password, comment, shareOwners, shareFirm }: VaultEntry): EntryDraft => ({
  site,
  url,
  login,
  password,
  comment,
  shareOwners,
  shareFirm,
});

function EntryView({
  entry: e,
  reused,
  firmName,
  onEdit,
  onDelete,
}: {
  entry: VaultEntry;
  reused: boolean;
  firmName: string;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { t } = useTranslation(["trousseau", "common"]);
  const locale = useLocale();
  const [reveal, setReveal] = useState(false);
  const weak = isWeak(e.password);
  return (
    <>
      <SheetHeader className="gap-3 border-b px-6 py-5 pr-12">
        <div className="flex items-center gap-3">
          <SiteAvatar site={e.site} url={e.url} className="size-12 rounded-xl text-lg" />
          <div className="grid min-w-0 gap-0.5">
            <SheetTitle className="truncate text-xl font-semibold">{e.site}</SheetTitle>
            <SheetDescription className="truncate">{domainOf(e.url) || t("sheet.noUrl")}</SheetDescription>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Badge variant="secondary">
            {e.shareOwners ? <Users /> : <User />}
            {e.shareOwners ? t("share.owners") : t("share.personal")}
          </Badge>
          {e.shareFirm && (
            <Badge variant="secondary">
              <Building2 /> {t("share.firm")}
            </Badge>
          )}
        </div>
      </SheetHeader>

      <div className="grid min-h-0 flex-1 content-start gap-6 overflow-y-auto px-6 py-6">
        {(weak || reused) && (
          <div className="flex gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <div>
              <p className="font-medium">{weak ? t("sheet.weak") : t("sheet.reused")}</p>
              <p className="text-muted-foreground text-xs">
                {weak && reused ? t("sheet.weakAndReusedText") : weak ? t("sheet.weakText") : t("sheet.reusedText")}
              </p>
            </div>
          </div>
        )}

        <dl className="grid gap-4">
          <Row label={t("fields.url")}>
            {e.url ? (
              <a
                href={hrefOf(e.url)}
                target="_blank"
                rel="noreferrer noopener"
                className="text-primary inline-flex min-w-0 items-center gap-1.5 truncate hover:underline"
              >
                {e.url} <ExternalLink className="size-3.5 shrink-0" />
              </a>
            ) : (
              <span className="text-muted-foreground">—</span>
            )}
          </Row>
          <Row
            label={t("fields.login")}
            action={<CopyButton value={e.login} label={t("copy.login")} message={t("copy.loginDone")} />}
          >
            <span className="truncate font-mono text-sm">{e.login || "—"}</span>
          </Row>
          <Row
            label={t("fields.password")}
            action={
              <span className="flex">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setReveal((r) => !r)}
                  aria-label={reveal ? t("fields.hidePassword") : t("fields.showPassword")}
                >
                  {reveal ? <EyeOff /> : <Eye />}
                </Button>
                <CopyButton value={e.password} label={t("copy.password")} message={t("copy.passwordDone")} />
              </span>
            }
          >
            <span className="grid gap-1.5">
              <span className="truncate font-mono text-sm tracking-wider">{reveal ? e.password : "•".repeat(14)}</span>
              <StrengthMeter password={e.password} />
            </span>
          </Row>
          <Row label={t("fields.comment")}>
            <span className="text-sm whitespace-pre-wrap">
              {e.comment || <span className="text-muted-foreground">—</span>}
            </span>
          </Row>
        </dl>

        <div className="grid gap-2">
          <h3 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">{t("sheet.access")}</h3>
          <ul className="grid gap-2 text-sm">
            <li className="flex items-center justify-between rounded-lg border px-3 py-2">
              <span className="flex items-center gap-2">
                <Users className="text-muted-foreground size-4" /> {t("share.vaultOwners")}
              </span>
              <span className="font-medium">{e.shareOwners ? t("common:states.yes") : t("common:states.no")}</span>
            </li>
            <li className="flex items-center justify-between rounded-lg border px-3 py-2">
              <span className="flex items-center gap-2">
                <Building2 className="text-muted-foreground size-4" /> {t("share.firmWith", { firm: firmName })}
              </span>
              <span className="font-medium">{e.shareFirm ? t("common:states.yes") : t("common:states.no")}</span>
            </li>
          </ul>
        </div>

        <p className="text-muted-foreground text-xs">
          {t("sheet.added", { date: formatFull(new Date(e.createdAt).toISOString(), locale) })}
          {e.updatedAt !== e.createdAt && (
            <> · {t("sheet.modified", { date: formatFull(new Date(e.updatedAt).toISOString(), locale) })}</>
          )}
        </p>
      </div>

      <SheetFooter className="flex-row justify-between gap-2 border-t px-6 py-4">
        <Button variant="outline" className="text-destructive hover:text-destructive" onClick={onDelete}>
          <Trash2 /> {t("common:actions.delete")}
        </Button>
        <Button onClick={onEdit}>
          <Pencil /> {t("common:actions.edit")}
        </Button>
      </SheetFooter>
    </>
  );
}

function Row({ label, action, children }: { label: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="bg-muted/40 flex items-center gap-3 rounded-xl px-4 py-3">
      <div className="grid min-w-0 flex-1 gap-1">
        <dt className="text-muted-foreground text-xs">{label}</dt>
        <dd className="min-w-0">{children}</dd>
      </div>
      {action}
    </div>
  );
}
