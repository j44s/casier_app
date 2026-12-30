"use client";

import { Asterisk, Lock, RotateCcw } from "lucide-react";
import type * as React from "react";

import type { Role } from "@casier/core/roles";
import {
  type Action,
  type ActionMap,
  actionsFor,
  compactPermissions,
  defaultPermissions,
  expandPermissions,
  isGrantable,
  isScoped,
  primaryAction,
  SERVICE_GROUPS,
  SERVICES,
  type ServiceId,
} from "@casier/core/services";
import { Button } from "@casier/ui/components/button";
import type { AccessDraft } from "../domain/access";
import { Switch } from "@casier/ui/components/switch";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

/** Puce d'action (Lecture, Création…) ou « * » (toutes les actions du service). */
function ActionChip({
  on,
  disabled,
  onClick,
  title,
  children,
}: {
  on: boolean;
  disabled: boolean;
  onClick: () => void;
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={disabled}
      onClick={onClick}
      title={title}
      className={cn(
        "inline-flex h-6 items-center gap-1 rounded-full border px-2 text-[11px] font-medium transition-colors disabled:pointer-events-none disabled:opacity-50",
        {
          "border-primary bg-primary text-primary-foreground": on,
          "text-muted-foreground hover:border-foreground/30": !on,
        },
      )}
    >
      {children}
    </button>
  );
}

/**
 * Permissions par service, façon Laravel : un interrupteur d'accès par service, puis ses actions
 * (lecture, création, modification, suppression) et « * » pour toutes ; « * Tous les droits » en tête.
 * Tant qu'on n'a rien changé, les permissions suivent le rôle.
 */
export function ServicesAccess({
  role,
  draft,
  onChange,
  locked = [],
}: {
  role: Role | null;
  draft: AccessDraft;
  onChange: (draft: AccessDraft) => void;
  /** Services qu'on ne peut pas modifier ici (ex. : l'administration pour soi-même). */
  locked?: { id: ServiceId; reason: string }[];
}) {
  const { t } = useTranslation(["administration", "common"]);
  /**
   * Ce que permet l'action dans ce service (infobulle de la puce). Chaque service n'a de texte que pour les actions
   * qu'il propose (`actionsFor`), d'où la conversion : la clé existe pour toute action affichée.
   */
  const actionHint = (id: ServiceId, a: Action) =>
    t(`services.${id}.actions.${a}` as `services.documents.actions.${Action}`);
  const map = expandPermissions(draft.custom ? draft.permissions : defaultPermissions(role), role);
  const compact = compactPermissions(map, role);
  const all = compact.length === 1 && compact[0] === "*";
  const isLocked = (id: ServiceId) => locked.some((l) => l.id === id);

  const commit = (next: ActionMap) => {
    // Les services verrouillés gardent leurs actions.
    for (const l of locked) next[l.id] = map[l.id];
    onChange({ custom: true, permissions: compactPermissions(next, role) });
  };

  const setActions = (id: ServiceId, actions: Action[]) => {
    const primary = primaryAction(id);
    // Sans l'action principale, le service n'est pas accessible : les autres actions n'ont pas de sens.
    let next = actions;
    if (next.length && !next.includes(primary)) next = [primary, ...next];
    commit({ ...map, [id]: next });
  };

  const toggleAction = (id: ServiceId, action: Action) => {
    const current = map[id] ?? [];
    if (current.includes(action)) {
      // Retirer l'action principale retire l'accès au service.
      setActions(id, action === primaryAction(id) ? [] : current.filter((a) => a !== action));
    } else setActions(id, [...current, action]);
  };

  const toggleAll = (on: boolean) =>
    commit(
      on
        ? Object.fromEntries(SERVICES.filter((s) => isGrantable(s.id, role)).map((s) => [s.id, actionsFor(s.id, role)]))
        : {},
    );

  return (
    <fieldset className="grid gap-3">
      <div className="flex items-center justify-between gap-3">
        <legend className="text-sm font-medium">{t("access.title")}</legend>
        {draft.custom ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onChange({ custom: false, permissions: defaultPermissions(role) })}
          >
            <RotateCcw /> {t("access.roleRights")}
          </Button>
        ) : (
          <span className="text-muted-foreground text-xs">{t("access.byRole")}</span>
        )}
      </div>

      <div className="grid gap-4 rounded-lg border p-3">
        {/* tous les droits */}
        <label className="bg-muted/50 flex cursor-pointer items-center gap-3 rounded-md px-2 py-2">
          <span className="bg-primary/10 text-primary grid size-7 shrink-0 place-items-center rounded-md">
            <Asterisk className="size-4" />
          </span>
          <span className="grid min-w-0 flex-1 gap-0.5">
            <span className="text-sm font-medium">{t("access.all")}</span>
            <span className="text-muted-foreground text-xs">{t("access.allHint")}</span>
          </span>
          <Switch
            checked={all}
            disabled={!role || locked.length > 0}
            onCheckedChange={toggleAll}
            aria-label={t("access.all")}
          />
        </label>

        {/* Rôle limité (invité) : les services hors de son périmètre ne sont pas proposés du tout. */}
        {SERVICE_GROUPS.map((g) => ({
          ...g,
          services: SERVICES.filter((s) => s.group === g.id && (!isScoped(role) || isGrantable(s.id, role))),
        }))
          .filter((g) => g.services.length > 0)
          .map((g) => (
            <div key={g.id} className="grid gap-1">
              <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                {t(`common:serviceGroups.${g.id}`)}
              </p>
              {g.services.map((s) => {
                const grantable = isGrantable(s.id, role);
                const lock = locked.find((l) => l.id === s.id);
                const disabled = !grantable || isLocked(s.id);
                const granted = map[s.id] ?? [];
                const actions = actionsFor(s.id, role);
                const full = actions.every((a) => granted.includes(a));
                const id = `service-${s.id}`;
                return (
                  <div key={s.id} className={cn("grid gap-1.5 rounded-md px-1 py-1.5", !grantable && "opacity-60")}>
                    <div className="flex items-center gap-3">
                      <label htmlFor={id} className="grid min-w-0 flex-1 cursor-pointer gap-0.5">
                        <span className="text-sm">{t(`common:services.${s.id}`)}</span>
                        <span className="text-muted-foreground text-xs">
                          {!grantable
                            ? !role
                              ? t("access.needRole")
                              : s.roles && !s.roles.includes(role)
                                ? t("access.rolesOnly", {
                                    roles: s.roles.map((r) => t(`common:roles.${r}`)).join(", "),
                                  })
                                : s.staffOnly
                                  ? t("access.staffOnly")
                                  : t("access.notForRole")
                            : (lock?.reason ?? t(`services.${s.id}.description`))}
                        </span>
                      </label>
                      {disabled && <Lock className="text-muted-foreground size-3.5 shrink-0" aria-hidden />}
                      <Switch
                        id={id}
                        size="sm"
                        checked={granted.length > 0}
                        disabled={disabled}
                        onCheckedChange={(on) => setActions(s.id, on ? actions : [])}
                      />
                    </div>
                    {/* actions du service (seulement s'il en propose plusieurs) */}
                    {grantable && actions.length > 1 && (
                      <div
                        className="flex flex-wrap gap-1.5"
                        role="group"
                        aria-label={t("access.actionsOf", { service: t(`common:services.${s.id}`) })}
                      >
                        {actions.map((a) => (
                          <ActionChip
                            key={a}
                            on={granted.includes(a)}
                            disabled={disabled}
                            title={`${s.id}.${a} · ${actionHint(s.id, a)}`}
                            onClick={() => toggleAction(s.id, a)}
                          >
                            {t(`common:permissions.${a}`)}
                          </ActionChip>
                        ))}
                        <ActionChip
                          on={full}
                          disabled={disabled}
                          title={t("access.allActionsTitle", { id: s.id })}
                          onClick={() => setActions(s.id, full ? [] : actions)}
                        >
                          <Asterisk className="size-3" aria-label={t("access.allActions")} />
                        </ActionChip>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
      </div>

      {/* permissions résultantes, telles qu'enregistrées */}
      <div className="grid gap-1.5">
        <p className="text-muted-foreground text-xs">{t("access.permissions")}</p>
        <div className="flex flex-wrap gap-1">
          {compact.length ? (
            compact.map((p) => (
              <code key={p} className="bg-muted rounded px-1.5 py-0.5 font-mono text-[11px]">
                {p}
              </code>
            ))
          ) : (
            <span className="text-muted-foreground text-xs">{t("access.none")}</span>
          )}
        </div>
      </div>
    </fieldset>
  );
}
