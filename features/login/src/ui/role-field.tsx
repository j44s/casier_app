"use client";

import { Briefcase, Building2, UserRound, Wrench } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { formatList } from "@casier/core/i18n";
import type { Role } from "@casier/core/roles";
import { ChoiceCards } from "@casier/ui/custom/choice-cards";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";

import type { LoginRole } from "../domain/login-options";

const ROLE_ICONS: Record<Role, LucideIcon> = {
  mainteneur: Wrench,
  collaborateur: Briefcase,
  adherent: Building2,
  invite: UserRound,
};

/** Choix du rôle de la session, pour une personne qui en a plusieurs : chaque carte liste ses entreprises. */
export function RoleField({
  roles,
  value,
  onChange,
}: {
  roles: LoginRole[];
  value: Role;
  onChange: (role: Role) => void;
}) {
  const { t } = useTranslation(["login", "common"]);
  const locale = useLocale();
  return (
    <ChoiceCards
      label={t("role.label")}
      value={value}
      onChange={onChange}
      options={roles.map((r) => ({
        value: r.id,
        title: t(`common:roles.${r.id}`),
        description: formatList(locale, r.companies),
        icon: ROLE_ICONS[r.id],
      }))}
      className="gap-2 sm:grid-cols-1"
    />
  );
}
