"use client";

import { BellRing, Check, Circle, KeyRound, Laptop, Monitor, ShieldCheck, Smartphone, TimerOff } from "lucide-react";
import type * as React from "react";
import { useState } from "react";
import { toast } from "sonner";

import type { Profile } from "@casier/account/lib/profile-store";
import { isValidPassword, PASSWORD_RULES } from "@casier/core/password";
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
import { formatSince } from "@casier/core/dates";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { useActiveSessions } from "../application/use-active-sessions";
import { useSessionTimeout } from "../application/use-session-timeout";
import type { ActiveSession } from "../domain/profile";
import { Row, Section } from "./section";

const SESSION_ICONS: Record<ActiveSession["kind"], React.ComponentType<{ className?: string }>> = {
  desktop: Monitor,
  phone: Smartphone,
  laptop: Laptop,
};

/** Mot de passe et sessions actives. */
export function SecuritySection({ profile, onPasswordChanged }: { profile: Profile; onPasswordChanged: () => void }) {
  const { t } = useTranslation(["profil", "common"]);
  const locale = useLocale();
  const [passwordOpen, setPasswordOpen] = useState(false);
  const { sessions, signOut, signOutOthers } = useActiveSessions();
  return (
    <Section title={t("security.title")} description={t("security.description")}>
      <div className="divide-y">
        <Row
          label={t("security.password")}
          description={t("security.changedSince", {
            since: formatSince(profile.passwordChangedAt, Date.now(), locale),
          })}
        >
          <Button variant="outline" size="sm" onClick={() => setPasswordOpen(true)}>
            <KeyRound /> {t("security.changePassword")}
          </Button>
        </Row>
        <div className="grid gap-3 py-4 last:pb-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium">{t("security.sessions")}</p>
            {sessions.length > 1 && (
              <Button
                variant="link"
                size="sm"
                className="h-auto p-0"
                onClick={() => {
                  signOutOthers();
                  toast.success(t("security.othersSignedOut"));
                }}
              >
                {t("security.signOutOthers")}
              </Button>
            )}
          </div>
          <ul className="grid gap-2">
            {sessions.map((s) => {
              const Icon = SESSION_ICONS[s.kind];
              const device = s.device ?? t("security.thisBrowser");
              const since = formatSince(s.lastActiveAt, Date.now(), locale);
              const detail = s.current ? t("security.activeNow") : [s.city, since].filter(Boolean).join(" · ");
              return (
                <li key={s.id} className="bg-muted/40 flex items-center gap-3 rounded-xl border px-3 py-2.5">
                  <span className="bg-background grid size-9 shrink-0 place-items-center rounded-lg border">
                    <Icon className="text-muted-foreground size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                      {device}
                      {s.current && (
                        <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                          {t("security.currentSession")}
                        </span>
                      )}
                    </p>
                    <p className="text-muted-foreground text-xs">{detail}</p>
                  </div>
                  {!s.current && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        signOut(s.id);
                        toast.success(t("security.signedOut", { device }));
                      }}
                    >
                      {t("security.signOut")}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
        <SessionTimeoutRow />
      </div>
      <Dialog open={passwordOpen} onOpenChange={setPasswordOpen}>
        <DialogContent className="sm:max-w-md">
          {passwordOpen && (
            <PasswordForm
              onCancel={() => setPasswordOpen(false)}
              onDone={() => {
                onPasswordChanged();
                setPasswordOpen(false);
                toast.success(t("security.passwordChanged"));
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </Section>
  );
}

/**
 * Déconnexion automatique : temps restant en direct et, en développement seulement, actions de test pour revoir
 * l'avertissement et l'écran « Votre session a expiré » sans attendre.
 */
function SessionTimeoutRow() {
  const { t } = useTranslation(["profil", "common"]);
  const { idleMinutes, warningSeconds, status, remainingLabel, testTools, expireNow, expireSoon } = useSessionTimeout();
  return (
    <div className="grid gap-3 py-4 last:pb-0">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm font-medium">{t("security.timeout")}</p>
          <p className="text-muted-foreground text-xs">{t("security.timeoutDescription", { minutes: idleMinutes })}</p>
        </div>
        {remainingLabel && (
          <span
            className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium tabular-nums", {
              "bg-amber-500/15 text-amber-700 dark:text-amber-400": status === "warning",
              "bg-muted text-muted-foreground": status !== "warning",
            })}
            title={t("security.remainingTitle")}
          >
            {t("security.expiresIn", { remaining: remainingLabel })}
          </span>
        )}
      </div>
      {testTools && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed px-3 py-2.5">
          <span className="bg-muted text-muted-foreground rounded px-1.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase">
            {t("security.test")}
          </span>
          <p className="text-muted-foreground mr-auto text-xs">{t("security.testDescription")}</p>
          <Button variant="outline" size="sm" onClick={expireSoon}>
            <BellRing /> {t("security.warn", { seconds: warningSeconds })}
          </Button>
          <Button variant="destructive" size="sm" onClick={expireNow}>
            <TimerOff /> {t("security.expireNow")}
          </Button>
        </div>
      )}
    </div>
  );
}

function PasswordForm({ onCancel, onDone }: { onCancel: () => void; onDone: () => void }) {
  const { t } = useTranslation(["profil", "common"]);
  const [values, setValues] = useState({ current: "", next: "", confirm: "" });
  const [submitted, setSubmitted] = useState(false);
  const errors = {
    current: !values.current ? t("password.currentRequired") : undefined,
    next: !isValidPassword(values.next)
      ? t("password.invalid")
      : values.next === values.current
        ? t("password.same")
        : undefined,
    confirm: values.confirm !== values.next ? t("password.mismatch") : undefined,
  };
  const FIELDS = [
    { key: "current", label: t("password.current"), autoComplete: "current-password" },
    { key: "next", label: t("password.next"), autoComplete: "new-password" },
    { key: "confirm", label: t("password.confirm"), autoComplete: "new-password" },
  ] as const;

  return (
    <form
      noValidate
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        setSubmitted(true);
        if (!Object.values(errors).some(Boolean)) onDone();
      }}
    >
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <ShieldCheck className="size-5" /> {t("security.changePassword")}
        </DialogTitle>
        <DialogDescription>{t("password.stayConnected")}</DialogDescription>
      </DialogHeader>
      {FIELDS.map(({ key, label, autoComplete }, i) => {
        const error = submitted && errors[key];
        return (
          <div key={key} className="grid gap-2">
            <Label htmlFor={`pwd-${key}`}>{label}</Label>
            <Input
              id={`pwd-${key}`}
              type="password"
              autoComplete={autoComplete}
              autoFocus={i === 0}
              value={values[key]}
              onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
              aria-invalid={Boolean(error)}
            />
            {error && <p className="text-destructive text-sm">{error}</p>}
            {key === "next" && (
              <ul className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                {PASSWORD_RULES.map((r) => {
                  const ok = r.test(values.next);
                  return (
                    <li
                      key={r.id}
                      className={cn("flex items-center gap-1.5", {
                        "text-emerald-600 dark:text-emerald-400": ok,
                        "text-muted-foreground": !ok,
                      })}
                    >
                      {ok ? <Check className="size-3.5 shrink-0" /> : <Circle className="size-3 shrink-0" />}
                      {t(`common:password.rules.${r.id}`)}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      })}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          {t("common:actions.cancel")}
        </Button>
        <Button type="submit">{t("common:actions.save")}</Button>
      </DialogFooter>
    </form>
  );
}
