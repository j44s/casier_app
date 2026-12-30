"use client";

import { Lock, ShieldCheck } from "lucide-react";

import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

/** Points forts (textes : `brand.features.<id>`). */
const FEATURES = [
  { id: "storage", icon: Lock },
  { id: "access", icon: ShieldCheck },
] as const;

/** Logo « C Casier ». */
export function CasierLogo({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-2.5 text-xl font-bold tracking-tight", className)}>
      <span className="bg-primary text-primary-foreground grid size-7 place-items-center rounded-md text-sm">C</span>
      Casier
    </div>
  );
}

/** Colonne de gauche (grand écran) : logo, accueil et points forts. */
export function BrandPanel() {
  const { t } = useTranslation("login");
  return (
    <div className="bg-muted/60 hidden flex-col justify-between border-r p-10 md:flex">
      <CasierLogo />

      <div className="mx-auto w-full max-w-sm">
        <h1 className="text-center text-3xl font-bold tracking-tight text-balance">{t("brand.welcome")}</h1>
        <p className="text-muted-foreground mt-3 text-center">{t("brand.intro")}</p>

        <ul className="mt-8 space-y-6">
          {FEATURES.map(({ id, icon: Icon }) => (
            <li key={id} className="flex gap-3">
              <span className="bg-background grid size-9 shrink-0 place-items-center rounded-lg border">
                <Icon className="text-primary size-4" />
              </span>
              <div>
                <p className="font-semibold">{t(`brand.features.${id}.title`)}</p>
                <p className="text-muted-foreground text-sm">{t(`brand.features.${id}.text`)}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <p className="text-muted-foreground text-xs">© {new Date().getFullYear()} Casier</p>
    </div>
  );
}
