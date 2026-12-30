"use client";

import { Lock, MoonStar, RotateCcw } from "lucide-react";
import type * as React from "react";
import { useState } from "react";
import { toast } from "sonner";

import { useServices } from "@casier/account/lib/access-store";
import { COMPANIES } from "@casier/core/companies";
import { Button } from "@casier/ui/components/button";
import { Checkbox } from "@casier/ui/components/checkbox";
import { Input } from "@casier/ui/components/input";
import { Switch } from "@casier/ui/components/switch";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { useNotificationPreferences } from "../application/use-notification-preferences";
import { EVENT_TYPES, eventAllowed, type EventType } from "../domain/notification";
import {
  type Channel,
  CHANNELS,
  DEFAULT_PREFERENCES,
  EMAIL_FREQUENCIES,
  EVENT_GROUPS,
  isLocked,
  type NotificationPreferences,
} from "../domain/preferences";
import { EventIcon } from "./event-icon";
import { useNotificationLabels } from "./use-labels";

/** Onglet « Préférences » : choisir quelles notifications recevoir, et où. */
export function NotificationPreferencesPanel() {
  const { preferences, save } = useNotificationPreferences();
  // Remonté quand les préférences enregistrées changent (chargement depuis le navigateur, enregistrement).
  return <PreferencesForm key={JSON.stringify(preferences)} initial={preferences} onSave={save} />;
}

function PreferencesForm({
  initial,
  onSave,
}: {
  initial: NotificationPreferences;
  onSave: (p: NotificationPreferences) => void;
}) {
  const { t } = useTranslation(["notifications", "common"]);
  const { eventLabel } = useNotificationLabels();
  const [draft, setDraft] = useState(initial);
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
  const isDefault = JSON.stringify(draft) === JSON.stringify(DEFAULT_PREFERENCES);
  // Seuls les types des services accessibles sont proposés.
  const { can } = useServices();
  const types = EVENT_TYPES.filter((t) => eventAllowed(t, can));
  const groups = EVENT_GROUPS.map((g) => ({ ...g, types: g.types.filter((type) => eventAllowed(type, can)) })).filter(
    (g) => g.types.length,
  );
  const emailUsed = types.some((type) => draft.channels[type].email);
  const mobileUsed = types.some((type) => draft.channels[type].mobile);

  const setCell = (type: EventType, channel: Channel, on: boolean) =>
    setDraft((d) => ({ ...d, channels: { ...d.channels, [type]: { ...d.channels[type], [channel]: on } } }));
  const setColumn = (channel: Channel, on: boolean) =>
    setDraft((d) => ({
      ...d,
      channels: Object.fromEntries(
        EVENT_TYPES.map((type) => [
          type,
          {
            ...d.channels[type],
            [channel]: isLocked(type, channel) ? true : types.includes(type) ? on : d.channels[type][channel],
          },
        ]),
      ) as NotificationPreferences["channels"],
    }));
  const columnState = (channel: Channel) => {
    const on = types.filter((type) => draft.channels[type][channel]).length;
    return on === types.length ? "all" : on === 0 ? "none" : "some";
  };

  return (
    <form
      className="grid gap-6 pb-24"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(draft);
        toast.success(t("preferences.saved"));
      }}
    >
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        {/* Types × canaux */}
        <section aria-labelledby="pref-types" className="bg-card overflow-hidden rounded-xl border">
          <div className="border-b px-5 py-4">
            <h2 id="pref-types" className="font-semibold">
              {t("preferences.types.title")}
            </h2>
            <p className="text-muted-foreground text-sm">{t("preferences.types.description")}</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="bg-muted/40 border-b">
                  <th scope="col" className="px-5 py-3 text-left font-medium">
                    {t("preferences.types.event")}
                  </th>
                  {CHANNELS.map((c) => {
                    const state = columnState(c);
                    return (
                      <th key={c} scope="col" className="w-28 px-2 py-3 text-center font-medium">
                        <span className="grid justify-items-center gap-1.5">
                          {t(`preferences.channels.${c}.short`)}
                          <Checkbox
                            checked={state === "all"}
                            indeterminate={state === "some"}
                            onCheckedChange={() => setColumn(c, state !== "all")}
                            aria-label={t(
                              state === "all" ? "preferences.types.disableAll" : "preferences.types.enableAll",
                              {
                                channel: t(`preferences.channels.${c}.inline`),
                              },
                            )}
                            className="data-indeterminate:border-primary data-indeterminate:bg-primary/30"
                          />
                        </span>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              {groups.map((group) => (
                <tbody key={group.id} className="border-b last:border-b-0">
                  <tr>
                    <th
                      colSpan={CHANNELS.length + 1}
                      scope="colgroup"
                      className="text-muted-foreground bg-muted/20 px-5 pt-3 pb-1.5 text-left text-xs font-semibold tracking-wide uppercase"
                    >
                      {t(`preferences.groups.${group.id}`)}
                    </th>
                  </tr>
                  {group.types.map((type) => (
                    <tr key={type} className="hover:bg-muted/30">
                      <th scope="row" className="px-5 py-3 text-left font-normal">
                        <span className="flex items-center gap-3">
                          <EventIcon type={type} />
                          <span className="min-w-0">
                            <span className="block font-medium">{eventLabel(type)}</span>
                            <span className="text-muted-foreground block text-xs">
                              {t(`events.${type}.description`)}
                            </span>
                          </span>
                        </span>
                      </th>
                      {CHANNELS.map((c) => {
                        const locked = isLocked(type, c);
                        return (
                          <td key={c} className="px-2 py-3 text-center">
                            <span
                              className="inline-flex items-center gap-1"
                              title={locked ? t("common:states.required") : undefined}
                            >
                              <Switch
                                checked={draft.channels[type][c]}
                                disabled={locked}
                                onCheckedChange={(on) => setCell(type, c, on)}
                                aria-label={t("preferences.types.switch", {
                                  event: eventLabel(type),
                                  channel: t(`preferences.channels.${c}.label`),
                                })}
                              />
                              {locked && (
                                <Lock
                                  className="text-muted-foreground size-3"
                                  aria-label={t("common:states.required")}
                                />
                              )}
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              ))}
            </table>
          </div>
          <p className="text-muted-foreground border-t px-5 py-3 text-xs">
            <Lock className="mr-1 inline size-3" aria-hidden />
            {t("preferences.types.footnote")}
          </p>
        </section>

        <div className="grid gap-6">
          {/* Fréquence des e-mails */}
          <Card title={t("preferences.email.title")} description={t("preferences.email.description")}>
            <div
              role="radiogroup"
              aria-label={t("preferences.email.frequency")}
              className={cn("grid gap-2", !emailUsed && "opacity-50")}
            >
              {EMAIL_FREQUENCIES.map((f) => (
                <label
                  key={f}
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm transition-colors",
                    {
                      "border-primary bg-primary/5": draft.emailFrequency === f,
                      "hover:bg-muted/50": draft.emailFrequency !== f,
                    },
                  )}
                >
                  <input
                    type="radio"
                    name="email-frequency"
                    value={f}
                    checked={draft.emailFrequency === f}
                    disabled={!emailUsed}
                    onChange={() => setDraft((d) => ({ ...d, emailFrequency: f }))}
                    className="accent-primary mt-0.5 size-4"
                  />
                  <span className="grid gap-0.5">
                    <span className="font-medium">{t(`preferences.email.frequencies.${f}.label`)}</span>
                    <span className="text-muted-foreground text-xs">
                      {t(`preferences.email.frequencies.${f}.description`)}
                    </span>
                  </span>
                </label>
              ))}
            </div>
            {emailUsed && draft.emailFrequency !== "immediate" && (
              <label className="flex items-center justify-between gap-3 text-sm">
                {t("preferences.email.sendTime")}
                <Input
                  type="time"
                  value={draft.digestTime}
                  onChange={(e) => setDraft((d) => ({ ...d, digestTime: e.target.value || "08:00" }))}
                  className="w-32"
                />
              </label>
            )}
            {!emailUsed && <p className="text-muted-foreground text-xs">{t("preferences.email.none")}</p>}
          </Card>

          {/* Ne pas déranger */}
          <Card
            title={t("preferences.quiet.title")}
            description={t("preferences.quiet.description")}
            icon={<MoonStar className="text-muted-foreground size-4" />}
          >
            <label className={cn("flex w-fit cursor-pointer items-center gap-3 text-sm", !mobileUsed && "opacity-50")}>
              <Switch
                checked={draft.quietHours.enabled}
                disabled={!mobileUsed}
                onCheckedChange={(enabled) => setDraft((d) => ({ ...d, quietHours: { ...d.quietHours, enabled } }))}
              />
              {t("preferences.quiet.enable")}
            </label>
            {draft.quietHours.enabled && mobileUsed && (
              <div className="grid grid-cols-2 gap-3">
                {(["from", "to"] as const).map((k) => (
                  <label key={k} className="grid gap-1 text-xs font-medium">
                    {t(`preferences.quiet.${k}`)}
                    <Input
                      type="time"
                      value={draft.quietHours[k]}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, quietHours: { ...d.quietHours, [k]: e.target.value } }))
                      }
                    />
                  </label>
                ))}
              </div>
            )}
          </Card>

          {/* Entreprises suivies */}
          <Card title={t("preferences.companies.title")} description={t("preferences.companies.description")}>
            <label className="flex cursor-pointer items-center gap-2.5 border-b pb-2 text-sm font-medium">
              <Checkbox
                checked={draft.companies.length === COMPANIES.length}
                indeterminate={draft.companies.length > 0 && draft.companies.length < COMPANIES.length}
                onCheckedChange={() =>
                  setDraft((d) => ({
                    ...d,
                    companies: d.companies.length === COMPANIES.length ? [] : COMPANIES.map((c) => c.id),
                  }))
                }
                className="data-indeterminate:border-primary data-indeterminate:bg-primary/30"
              />
              {t("preferences.companies.all")}
              <span className="text-muted-foreground ml-auto text-xs tabular-nums">
                {draft.companies.length}/{COMPANIES.length}
              </span>
            </label>
            <ul className="grid gap-0.5">
              {COMPANIES.map((c) => (
                <li key={c.id}>
                  <label className="hover:bg-muted/50 flex cursor-pointer items-center gap-2.5 rounded-md px-1 py-1.5 text-sm">
                    <Checkbox
                      checked={draft.companies.includes(c.id)}
                      onCheckedChange={(on) =>
                        setDraft((d) => ({
                          ...d,
                          companies: on
                            ? COMPANIES.filter((x) => x.id === c.id || d.companies.includes(x.id)).map((x) => x.id)
                            : d.companies.filter((x) => x !== c.id),
                        }))
                      }
                    />
                    <span className={cn("size-2.5 rounded-full", c.color)} aria-hidden />
                    {c.name}
                    <span className="text-muted-foreground ml-auto text-xs">{c.city}</span>
                  </label>
                </li>
              ))}
            </ul>
            <p className="text-muted-foreground text-xs">{t("preferences.companies.personal")}</p>
          </Card>
        </div>
      </div>

      {/* Barre d'enregistrement, collée en bas de l'écran */}
      <div className="bg-background/95 sticky bottom-0 z-[5] flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 shadow-lg backdrop-blur">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-muted-foreground"
          disabled={isDefault}
          onClick={() => setDraft(DEFAULT_PREFERENCES)}
        >
          <RotateCcw /> {t("preferences.restoreDefaults")}
        </Button>
        <div className="flex items-center gap-3">
          {dirty && <span className="text-muted-foreground hidden text-sm sm:inline">{t("preferences.unsaved")}</span>}
          <Button type="button" variant="outline" disabled={!dirty} onClick={() => setDraft(initial)}>
            {t("common:actions.cancel")}
          </Button>
          <Button type="submit" disabled={!dirty}>
            {t("common:actions.save")}
          </Button>
        </div>
      </div>
    </form>
  );
}

function Card({
  title,
  description,
  icon,
  children,
}: {
  title: string;
  description: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="bg-card grid gap-4 rounded-xl border p-5">
      <div>
        <h2 className="flex items-center gap-2 font-semibold">
          {icon}
          {title}
        </h2>
        <p className="text-muted-foreground text-sm">{description}</p>
      </div>
      {children}
    </section>
  );
}
