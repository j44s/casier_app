"use client";

import { RotateCw } from "lucide-react";

import type { EnvironmentId } from "@casier/core/environments";
import { Button } from "@casier/ui/components/button";
import { Label } from "@casier/ui/components/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@casier/ui/components/select";
import { Skeleton } from "@casier/ui/components/skeleton";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { useLoginOptions } from "../application/use-login-options";

import { cn } from "@casier/ui/lib/utils";

/** Choix de l'environnement de connexion, parmi ceux que renvoie l'API (chargement, erreur avec « Réessayer »). */
export function EnvironmentField({
  identifier,
  value,
  onChange,
}: {
  /** Identifiant saisi à l'étape 1 : l'API renvoie les environnements de cette personne. */
  identifier: string;
  value: EnvironmentId | null;
  onChange: (value: EnvironmentId | null) => void;
}) {
  const { t } = useTranslation(["login", "common"]);
  const { environments, isPending, isError, refetch, isFetching } = useLoginOptions(identifier);
  // Libellé traduit si l'application le connaît, sinon celui de l'API.
  const items = environments.map((e) => ({
    value: e.id,
    label: t(`common:environments.${e.id}`, { defaultValue: e.label }),
  }));

  return (
    <>
      <Label htmlFor="environment">{t("environment.label")}</Label>
      {isPending ? (
        <Skeleton className="h-9 w-full" aria-label={t("environment.loading")} />
      ) : isError ? (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-md border px-3 py-2 text-sm">
          <span className="text-destructive">{t("environment.error")}</span>
          <Button type="button" variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
            <RotateCw className={cn({ "animate-spin": isFetching })} /> {t("environment.retry")}
          </Button>
        </div>
      ) : items.length === 0 ? (
        <p role="alert" className="text-muted-foreground text-sm">
          {t("environment.empty")}
        </p>
      ) : (
        <Select items={items} value={value} onValueChange={(v) => onChange(v as EnvironmentId | null)}>
          <SelectTrigger id="environment" className="w-full">
            <SelectValue placeholder={t("environment.placeholder")} />
          </SelectTrigger>
          <SelectContent>
            {items.map((e) => (
              <SelectItem key={e.value} value={e.value}>
                {e.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </>
  );
}
