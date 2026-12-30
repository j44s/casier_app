"use client";

import { ChevronsUpDown, Star } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
} from "@casier/ui/components/combobox";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@casier/ui/components/sidebar";
import { CompanyBadge } from "@casier/profil/ui/company-badge";
import { type Company } from "@casier/core/companies";
import { roleLabel } from "@casier/core/roles";
import { canOpenRoute, routeRule } from "@casier/core/routes";
import { UserAvatar } from "@casier/account/components/user-avatar";
import { fullNameOf, useProfile } from "@casier/account/lib/profile-store";
import { pickCompany, useCurrentCompany, useMyCompanies } from "@casier/account/lib/current-company";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";

function Lines({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="grid min-w-0 flex-1 text-left leading-tight">
      <span className="truncate text-sidebar-accent-foreground text-sm font-semibold">{title}</span>
      <span className="truncate text-xs opacity-70">{subtitle}</span>
    </div>
  );
}

/**
 * Premier élément de la barre latérale, selon l'espace :
 * - entreprise : l'entreprise courante, qui ouvre sur le côté la liste des entreprises avec recherche ;
 * - utilisateur : l'utilisateur connecté, en simple affichage.
 */
export function SpaceHeader({ space }: { space: "entreprise" | "utilisateur" }) {
  const { t } = useTranslation(["shell", "common"]);
  const { isMobile } = useSidebar();
  const { profile } = useProfile();
  // Entreprise courante, partagée avec les écrans (messagerie…) ; par défaut l'entreprise favorite du profil.
  const company = useCurrentCompany();
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  // Seulement les entreprises de la personne, avec son rôle dans chacune ; la favorite en tête.
  const memberships = useMyCompanies();
  const roleOf = new Map(memberships.map((m) => [m.company.id, m.role]));
  const showRoles = new Set(roleOf.values()).size > 1;
  const mine = memberships.map((m) => m.company);
  const favorite = mine.find((c) => c.id === profile.favoriteCompany);
  const items = favorite ? [favorite, ...mine.filter((c) => c.id !== favorite.id)] : mine;

  /**
   * Changer d'entreprise change le rôle : un écran que le nouveau rôle ne peut pas ouvrir ramène d'abord à l'accueil,
   * puis l'entreprise change (sinon l'écran, recalculé avec le nouveau rôle, signalerait un accès refusé).
   */
  const [pending, setPending] = useState<string | null>(null);
  const choose = (c: Company) => {
    const role = roleOf.get(c.id);
    if (role && routeRule(pathname) && !canOpenRoute(pathname, role)) {
      setPending(c.id);
      router.push("/");
    } else pickCompany(c.id);
  };
  useEffect(() => {
    if (pending && pathname === "/") {
      pickCompany(pending);
      setPending(null);
    }
  }, [pending, pathname]);

  if (space === "utilisateur") {
    const fullName = fullNameOf(profile);
    return (
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton
            size="lg"
            tooltip={fullName}
            render={<div aria-label={t("company.connectedUser", { name: fullName })} />}
            className="cursor-default hover:bg-transparent hover:text-inherit active:bg-transparent"
          >
            <UserAvatar
              className="size-8 rounded-lg after:rounded-lg [&_img]:rounded-lg"
              fallbackClassName="rounded-lg text-xs"
            />
            <Lines title={fullName} subtitle={profile.email} />
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    );
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <Combobox items={items} value={company} onValueChange={(c) => c && choose(c)} itemToStringLabel={(c) => c.name}>
          <ComboboxTrigger
            render={
              <SidebarMenuButton
                size="lg"
                className="data-popup-open:bg-sidebar-accent data-popup-open:text-sidebar-accent-foreground [&>svg:last-child]:hidden"
              />
            }
          >
            <CompanyBadge company={company} className="size-8" />
            <Lines
              title={company.name}
              subtitle={
                showRoles
                  ? `${roleLabel(roleOf.get(company.id)!, locale)} · ${company.city}`
                  : `${company.city} · ${t("company.files", { count: company.documents })}`
              }
            />
            <ChevronsUpDown className="ml-auto size-4" />
          </ComboboxTrigger>

          <ComboboxContent side={isMobile ? "bottom" : "right"} align="start" sideOffset={8} className="w-72 min-w-72">
            <ComboboxInput placeholder={t("company.search")} showTrigger={false} />
            <div className="text-muted-foreground px-3 pt-2.5 pb-1 text-xs font-medium">{t("company.list")}</div>
            <ComboboxEmpty>{t("company.empty")}</ComboboxEmpty>
            <ComboboxList>
              {(c: Company) => (
                <ComboboxItem key={c.id} value={c} className="gap-2.5 py-2">
                  <CompanyBadge company={c} className="size-7 rounded-md [&_svg]:size-3.5!" />
                  <div className="grid min-w-0 flex-1 leading-tight">
                    <span className="flex items-center gap-1 truncate">
                      {c.name}
                      {c.id === favorite?.id && (
                        <Star
                          className="size-3 shrink-0 fill-amber-400 text-amber-400"
                          aria-label={t("company.favorite")}
                        />
                      )}
                    </span>
                    <span className="text-muted-foreground truncate text-xs">
                      {showRoles ? `${roleLabel(roleOf.get(c.id)!, locale)} · ${c.city}` : c.city}
                    </span>
                  </div>
                  <span className="text-muted-foreground text-xs tabular-nums">{c.documents}</span>
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
