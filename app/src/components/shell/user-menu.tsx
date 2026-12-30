"use client";

import { CircleHelp, Info, LifeBuoy, LogOut, Settings } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { AssistanceDialog } from "@casier/assistance/ui/assistance-dialog";
import { SupportDialog } from "@casier/assistance/ui/support-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@casier/ui/components/dropdown-menu";
import { UserAvatar } from "@casier/account/components/user-avatar";
import { fullNameOf, useProfile } from "@casier/account/lib/profile-store";
import { SignOutLoader } from "@casier/session-loader/ui/sign-out-loader";
import { useServices } from "@casier/account/lib/access-store";
import { hasUserSpace, roleLabel } from "@casier/core/roles";
import { environmentInfo } from "@casier/core/environments";
import { useSessionEnvironment } from "@casier/account/lib/session-environment";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";

/** Avatar (initiales) de la barre d'application, qui ouvre un menu avec les infos de l'utilisateur. */
export function UserMenu() {
  const { t } = useTranslation(["shell", "common"]);
  const locale = useLocale();
  const [supportOpen, setSupportOpen] = useState(false);
  const { profile } = useProfile();
  // Environnement choisi à la connexion.
  const environment = environmentInfo(useSessionEnvironment());
  const [assistanceOpen, setAssistanceOpen] = useState(false);
  const { can } = useServices();
  // Invité : ni espace utilisateur (« Paramètres »), ni service Assistance.
  const userSpace = hasUserSpace(profile.role);
  /** Prénom affiché pendant la déconnexion (le profil change dès que la session est fermée). */
  const [leaving, setLeaving] = useState<string | null>(null);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          className="focus-visible:ring-ring/50 rounded-full outline-none focus-visible:ring-3"
          aria-label={t("account.menu", { name: fullNameOf(profile) })}
        >
          <UserAvatar className="hover:ring-border size-8 transition-shadow hover:ring-2" fallbackClassName="text-xs" />
        </DropdownMenuTrigger>

        <DropdownMenuContent side="bottom" align="end" sideOffset={8} className="w-72 min-w-72 p-0">
          <div className="flex items-center gap-3 p-4">
            <UserAvatar className="size-11" />
            <div className="min-w-0">
              <div className="truncate font-semibold">{fullNameOf(profile)}</div>
              <div className="text-muted-foreground truncate text-xs">{profile.email}</div>
            </div>
          </div>

          <dl className="bg-muted/50 mx-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-md px-3 py-2.5 text-xs">
            <dt className="text-muted-foreground">{t("account.environment")}</dt>
            <dd className="text-right font-medium">{t(`common:environments.${environment.value}`)}</dd>
            <dt className="text-muted-foreground">{t("account.role")}</dt>
            <dd className="text-right font-medium">{roleLabel(profile.role, locale)}</dd>
            {/* Dernière connexion fictive (maquette). */}
            <dt className="text-muted-foreground">{t("account.lastLogin")}</dt>
            <dd className="text-right font-medium">{t("account.lastLoginValue")}</dd>
          </dl>

          <DropdownMenuGroup className="p-1 pt-2">
            {userSpace && (
              <DropdownMenuItem render={<Link href="/profil" />}>
                <Settings /> {t("account.settings")}
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={() => setSupportOpen(true)}>
              <CircleHelp /> {t("account.help")}
            </DropdownMenuItem>
            {can("assistance") && (
              <DropdownMenuItem onClick={() => setAssistanceOpen(true)}>
                <LifeBuoy /> {t("account.support")}
              </DropdownMenuItem>
            )}
            {/* Pour tous les rôles, invité compris. */}
            <DropdownMenuItem render={<Link href="/informations-legales" />}>
              <Info /> {t("account.legalInfo")}
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator className="my-0" />
          <DropdownMenuGroup className="p-1">
            <DropdownMenuItem variant="destructive" onClick={() => setLeaving(profile.firstName)}>
              <LogOut /> {t("account.signOut")}
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <SupportDialog open={supportOpen} onOpenChange={setSupportOpen} />
      <AssistanceDialog open={assistanceOpen} onOpenChange={setAssistanceOpen} />
      {leaving !== null && <SignOutLoader firstName={leaving} />}
    </>
  );
}
