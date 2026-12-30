"use client";

import { Check, Clock, Eye, Info, Pencil, Trash2, UserPlus, UsersRound } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { addDays, today as currentDay } from "@casier/core/dates";
import { intlLocale, type Locale } from "@casier/core/i18n";
import { isValidEmail } from "@casier/core/validation";
import { Button } from "@casier/ui/components/button";
import { Card } from "@casier/ui/components/card";
import { Initials } from "@casier/ui/components/initials";
import { Textarea } from "@casier/ui/components/textarea";
import { ChoiceCards } from "@casier/ui/custom/choice-cards";
import { EditSheet, TextField } from "@casier/ui/custom/edit-sheet";
import { Segmented } from "@casier/ui/custom/segmented";
import { StatusBadge } from "@casier/ui/custom/status-badge";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { ACCESS_LEVELS, type Access, type Guest } from "../domain/company";
import { Note } from "./parts";

/** Durées proposées, dans l'ordre (libellés : `guests.expiries.<id>`). */
const EXPIRIES = ["never", "30", "90", "custom"] as const;
type Expiry = (typeof EXPIRIES)[number];

const inDays = (n: number) => addDays(currentDay(), n);
const longDate = (iso: string, locale: Locale) =>
  new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString(intlLocale(locale), {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

type Draft = { id: string; name: string; email: string; access: Access; expiry: Expiry; date: string; message: string };

/** Invités du coffre : accès limités (niveau, date de fin), invitation et modification dans un panneau latéral. */
export function GuestsTab({
  guests,
  companyName,
  canCreate,
  canEdit,
  canDelete,
  onChange,
}: {
  guests: Guest[];
  companyName: string;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  onChange: (guests: Guest[]) => void;
}) {
  const { t } = useTranslation(["parametres-entreprise", "common"]);
  const locale = useLocale();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [errors, setErrors] = useState<{ email?: string; date?: string }>({});
  const isNew = draft ? !guests.some((g) => g.id === draft.id) : false;
  const today = currentDay();

  const invite = () => {
    setErrors({});
    setDraft({
      id: crypto.randomUUID(),
      name: "",
      email: "",
      access: "telechargement",
      expiry: "90",
      date: inDays(90),
      message: "",
    });
  };
  const edit = (g: Guest) => {
    setErrors({});
    setDraft({
      id: g.id,
      name: g.name,
      email: g.email,
      access: g.access,
      expiry: g.expiresAt ? "custom" : "never",
      date: g.expiresAt?.slice(0, 10) ?? inDays(90),
      message: "",
    });
  };
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => (d ? { ...d, [key]: value } : d));

  const expired = (g: Guest) => Boolean(g.expiresAt && g.expiresAt.slice(0, 10) < today);

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <Note icon={Info} className="max-w-2xl">
          {t("guests.note", { company: companyName })}
        </Note>
        {canCreate && guests.length > 0 && (
          <Button onClick={invite}>
            <UserPlus /> {t("guests.invite")}
          </Button>
        )}
      </div>

      {guests.length === 0 ? (
        <Card className="grid justify-items-center gap-3 px-6 py-14 text-center">
          <span className="bg-muted grid size-14 place-items-center rounded-full">
            <UsersRound className="text-muted-foreground size-7" />
          </span>
          <p className="font-medium">{t("guests.emptyTitle")}</p>
          <p className="text-muted-foreground max-w-md text-sm">{t("guests.emptyText")}</p>
          {canCreate && (
            <Button className="mt-2" onClick={invite}>
              <UserPlus /> {t("guests.invite")}
            </Button>
          )}
        </Card>
      ) : (
        <Card className="gap-0 overflow-hidden p-0">
          <ul className="divide-y">
            {guests.map((g) => (
              <li
                key={g.id}
                className={cn("flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3", expired(g) && "opacity-60")}
              >
                <Initials name={g.name || g.email} className="size-10 text-sm ring-0" />
                <div className="grid min-w-0 flex-1 basis-48">
                  <span className="truncate text-sm font-medium">{g.name || g.email}</span>
                  {g.name && <span className="text-muted-foreground truncate text-xs">{g.email}</span>}
                </div>
                <StatusBadge tone="neutral" icon={Eye} className="text-foreground">
                  {t(`guests.access.${g.access}`)}
                </StatusBadge>
                <span className="text-muted-foreground w-44 text-xs">
                  {expired(g)
                    ? t("guests.expiredOn", { date: longDate(g.expiresAt!, locale) })
                    : g.expiresAt
                      ? t("guests.until", { date: longDate(g.expiresAt, locale) })
                      : t("guests.noLimit")}
                </span>
                <span
                  className={cn("inline-flex w-32 items-center gap-1 text-xs font-medium", {
                    "text-emerald-700 dark:text-emerald-400": g.accepted,
                    "text-amber-700 dark:text-amber-400": !g.accepted,
                  })}
                >
                  {g.accepted ? <Check className="size-3.5" /> : <Clock className="size-3.5" />}
                  {g.accepted ? t("guests.accepted") : t("guests.pending")}
                </span>
                <span className="ml-auto flex gap-1">
                  {canEdit && (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t("guests.editAccess", { name: g.name || g.email })}
                      onClick={() => edit(g)}
                    >
                      <Pencil />
                    </Button>
                  )}
                  {canDelete && (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t("guests.removeAccess", { name: g.name || g.email })}
                      onClick={() => {
                        onChange(guests.filter((x) => x.id !== g.id));
                        toast.success(t("guests.removed"), {
                          description: g.email,
                          action: { label: t("common:actions.cancel"), onClick: () => onChange(guests) },
                        });
                      }}
                    >
                      <Trash2 />
                    </Button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <EditSheet
        open={draft !== null}
        onClose={() => setDraft(null)}
        title={isNew ? t("guests.invite") : t("guests.editTitle")}
        description={isNew ? t("guests.inviteDescription", { company: companyName }) : draft?.email}
        submitLabel={isNew ? t("guests.sendInvitation") : undefined}
        onSubmit={() => {
          if (!draft) return;
          const e: typeof errors = {};
          const email = draft.email.trim().toLowerCase();
          if (!isValidEmail(email)) e.email = t("guests.errors.email");
          else if (isNew && guests.some((g) => g.email.toLowerCase() === email)) e.email = t("guests.errors.duplicate");
          if (draft.expiry === "custom" && !(draft.date > today)) e.date = t("guests.errors.date");
          if (e.email || e.date) {
            setErrors(e);
            return false;
          }
          const expiresAt =
            draft.expiry === "never" ? null : draft.expiry === "custom" ? draft.date : inDays(Number(draft.expiry));
          const previous = guests.find((g) => g.id === draft.id);
          const guest: Guest = {
            id: draft.id,
            name: draft.name.trim(),
            email,
            access: draft.access,
            expiresAt,
            invitedAt: previous?.invitedAt ?? new Date().toISOString(),
            accepted: previous?.accepted ?? false,
          };
          onChange(isNew ? [...guests, guest] : guests.map((g) => (g.id === guest.id ? guest : g)));
          toast.success(isNew ? t("guests.invitationSent") : t("guests.updated"), { description: email });
        }}
      >
        {draft && (
          <>
            {isNew && (
              <TextField
                label={t("fields.email")}
                required
                type="email"
                value={draft.email}
                error={errors.email}
                onChange={(e) => {
                  set("email", e.target.value);
                  setErrors((x) => ({ ...x, email: undefined }));
                }}
              />
            )}
            <TextField label={t("guests.name")} value={draft.name} onChange={(e) => set("name", e.target.value)} />
            <fieldset className="grid gap-2">
              <legend className="mb-2 text-sm font-medium">{t("guests.accessLabel")}</legend>
              <ChoiceCards
                label={t("guests.accessLabel")}
                value={draft.access}
                onChange={(a) => set("access", a)}
                options={ACCESS_LEVELS.map((a) => ({
                  value: a,
                  title: t(`guests.access.${a}`),
                  description: t(`guests.accessHint.${a}`),
                }))}
                className="gap-2 sm:grid-cols-1"
              />
            </fieldset>
            <div className="grid gap-2">
              <span className="text-sm font-medium">{t("guests.duration")}</span>
              <Segmented
                label={t("guests.duration")}
                value={draft.expiry}
                options={EXPIRIES.map((value) => ({ value, label: t(`guests.expiries.${value}`) }))}
                onChange={(v) => set("expiry", v)}
              />
              {draft.expiry === "custom" && (
                <TextField
                  label={t("guests.untilLabel")}
                  type="date"
                  min={inDays(1)}
                  value={draft.date}
                  error={errors.date}
                  onChange={(e) => {
                    set("date", e.target.value);
                    setErrors((x) => ({ ...x, date: undefined }));
                  }}
                  className="max-w-56"
                />
              )}
            </div>
            {isNew && (
              <div className="grid gap-1.5">
                <label htmlFor="guest-message" className="text-sm font-medium">
                  {t("guests.message")}
                </label>
                <Textarea
                  id="guest-message"
                  value={draft.message}
                  onChange={(e) => set("message", e.target.value)}
                  placeholder={t("guests.messagePlaceholder")}
                  className="min-h-24"
                />
              </div>
            )}
          </>
        )}
      </EditSheet>
    </div>
  );
}
