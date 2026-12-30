"use client";

import { Calculator, Circle, CircleCheck } from "lucide-react";
import Link from "next/link";

import { Button } from "@casier/ui/components/button";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import type { SetupRequirement } from "../../domain/cash-journal";

type CalendarWelcomeViewProps = {
  checks: { id: SetupRequirement; ok: boolean }[];
  canSettings: boolean;
};

/** État de bienvenue / prérequis affiché tant que le paramétrage minimal du journal n'est pas finalisé. */
export function CalendarWelcomeView({ checks, canSettings }: CalendarWelcomeViewProps) {
  const { t } = useTranslation("journal-caisse");
  return (
    <div className="grid gap-6">
      <div className="grid gap-1">
        <h1 className="text-2xl font-semibold">{t("page.title")}</h1>
      </div>
      <div className="grid min-h-[26rem] place-content-center justify-items-center gap-5 rounded-2xl border border-dashed px-6 py-16 text-center">
        <span className="bg-muted text-muted-foreground grid size-16 place-items-center rounded-2xl">
          <Calculator className="size-8" />
        </span>
        <div className="grid max-w-md gap-1.5">
          <h2 className="text-xl font-semibold">{t("welcome.title")}</h2>
          <p className="text-muted-foreground text-sm">{t("welcome.description")}</p>
        </div>
        <ul className="bg-card grid w-full max-w-md gap-2.5 rounded-xl border p-4 text-left text-sm">
          {checks.map(({ id, ok }) => (
            <li key={id} className={cn("flex items-center gap-2.5", { "text-muted-foreground": ok })}>
              {ok ? (
                <CircleCheck className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Circle className="text-muted-foreground size-4 shrink-0" />
              )}
              <span className={cn({ "line-through decoration-1": ok })}>{t(`welcome.requirements.${id}`)}</span>
            </li>
          ))}
        </ul>
        {canSettings ? (
          <Button nativeButton={false} render={<Link href="/journal-caisse/parametres" />}>
            {t("welcome.continue")}
          </Button>
        ) : (
          <p className="text-muted-foreground max-w-md text-xs">{t("welcome.noAccess")}</p>
        )}
      </div>
    </div>
  );
}
