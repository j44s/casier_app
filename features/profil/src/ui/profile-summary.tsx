"use client";

import { BadgeCheck, Circle } from "lucide-react";

import { useCurrentCompany, useMyCompanies } from "@casier/account/lib/current-company";
import type { Profile } from "@casier/account/lib/profile-store";
import { environmentInfo } from "@casier/core/environments";
import { useSessionEnvironment } from "@casier/account/lib/session-environment";
import { roleLabel } from "@casier/core/roles";
import { formatNumber, intlLocale } from "@casier/core/i18n";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { useTwoFactor } from "../application/use-two-factor";
import { profileCompletion } from "../domain/profile";
import { Section } from "./section";

/** Colonne de droite : complétude du profil et compte. */
/** Date d'inscription fictive (maquette). */
const MEMBER_SINCE = "2024-03-01T12:00:00Z";

export function ProfileSummary({ profile }: { profile: Profile }) {
  const { t } = useTranslation(["profil", "common"]);
  const locale = useLocale();
  const environment = environmentInfo(useSessionEnvironment());
  const { state: twoFactor } = useTwoFactor();
  const { checklist, completion } = profileCompletion(profile, Boolean(twoFactor));
  const company = useCurrentCompany();
  // Plusieurs rôles selon l'entreprise : on les détaille sous le rôle actif.
  const memberships = useMyCompanies();
  const severalRoles = new Set(memberships.map((m) => m.role)).size > 1;

  return (
    <aside className="grid gap-6 lg:sticky lg:top-32">
      <Section title={t("summary.completion")}>
        <div className="flex items-center gap-4">
          <ProgressRing value={completion} />
          <p className="text-muted-foreground text-sm">
            {completion === 100 ? t("summary.complete") : t("summary.incomplete")}
          </p>
        </div>
        <ul className="grid gap-2 text-sm">
          {checklist.map((step) => (
            <li key={step.id} className={cn("flex items-center gap-2", step.done && "text-muted-foreground")}>
              {step.done ? (
                <BadgeCheck className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Circle className="text-muted-foreground size-4 shrink-0" />
              )}
              <span className={cn(step.done && "line-through decoration-1")}>{t(`summary.checklist.${step.id}`)}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title={t("summary.account")}>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2.5 text-sm">
          <dt className="text-muted-foreground">{t("fields.role")}</dt>
          <dd className="text-right font-medium">
            {roleLabel(profile.role, locale)}
            {severalRoles && <span className="text-muted-foreground block text-xs font-normal">{company.name}</span>}
          </dd>
          <dt className="text-muted-foreground">{t("summary.environment")}</dt>
          <dd className="text-right font-medium">{t(`common:environments.${environment.value}`)}</dd>
          <dt className="text-muted-foreground">{t("summary.memberSince")}</dt>
          <dd className="text-right font-medium">
            {new Date(MEMBER_SINCE).toLocaleDateString(intlLocale(locale), { month: "long", year: "numeric" })}
          </dd>
        </dl>
        {severalRoles && (
          <div className="grid gap-2 border-t pt-4">
            <h3 className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
              {t("summary.rolesByCompany")}
            </h3>
            <ul className="grid gap-1.5 text-sm">
              {memberships.map((m) => (
                <li key={m.company.id} className="flex items-center justify-between gap-3">
                  <span className={cn("truncate", m.company.id === company.id && "font-medium")}>{m.company.name}</span>
                  <span className="text-muted-foreground shrink-0 text-xs">{roleLabel(m.role, locale)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Section>
    </aside>
  );
}

function ProgressRing({ value }: { value: number }) {
  const { t } = useTranslation(["profil", "common"]);
  const locale = useLocale();
  const r = 26;
  const c = 2 * Math.PI * r;
  return (
    <div
      className="relative grid size-16 shrink-0 place-items-center"
      role="img"
      aria-label={t("summary.completedAt", { value })}
    >
      <svg viewBox="0 0 64 64" className="absolute inset-0 -rotate-90">
        <circle cx="32" cy="32" r={r} fill="none" strokeWidth="6" className="stroke-muted" />
        <circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - value / 100)}
          className="stroke-primary transition-[stroke-dashoffset] duration-500"
        />
      </svg>
      <span className="text-sm font-semibold tabular-nums">
        {formatNumber(locale, value / 100, { style: "percent" })}
      </span>
    </div>
  );
}
