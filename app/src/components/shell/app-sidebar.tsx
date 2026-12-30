"use client";

import {
  Activity,
  ArrowLeft,
  Banknote,
  Bell,
  Calculator,
  FolderClosed,
  FolderOpen,
  Home,
  Info,
  KeyRound,
  Landmark,
  LayoutDashboard,
  LayoutGrid,
  LifeBuoy,
  Mail,
  MessagesSquare,
  Newspaper,
  Package,
  ReceiptEuro,
  Scale,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Tag,
  User,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import { Fragment, useEffect } from "react";

import { SpaceHeader } from "@/components/shell/space-header";
import type { resources } from "@/i18n/messages";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { useProfile } from "@casier/account/lib/profile-store";
import { SESSION_TEST_TOOLS } from "@casier/account/lib/session-expiry";
import { useCurrentCompany } from "@casier/account/lib/current-company";
import { hasUserSpace, isStaff } from "@casier/core/roles";
import { canOpenRoute, isStaffRoute } from "@casier/core/routes";
import { useServices } from "@casier/account/lib/access-store";
import { useMessagerie } from "@casier/messagerie/application/use-messagerie";
import { useEmails } from "@casier/email/application/use-emails";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
  useSidebar,
} from "@casier/ui/components/sidebar";

/** Numéro de version affiché en bas de la barre latérale (fictif). */
const APP_VERSION = "2.4.1";

/** Clé d'un intitulé de navigation (`nav.…`, espace de noms « shell »). */
export type NavLabel = keyof typeof resources.fr.nav;

type NavItem = {
  href: string;
  /** Intitulé, traduit à l'affichage (`nav.…`). */
  label: NavLabel;
  icon: LucideIcon;
  /** Entrée d'ordre légal (RGPD…), dans son propre groupe, après les autres. */
  legal?: boolean;
  /** Service annexe (tableau de bord, démarches…), dans le groupe « Autres services ». */
  other?: boolean;
  /** Paramétrage de l'espace, dans son propre groupe, en dernier. */
  settings?: boolean;
  /** Écran réservé aux environnements de développement (`NEXT_PUBLIC_SESSION_TEST_TOOLS=true`). */
  test?: boolean;
};

type Space = { id: "entreprise" | "utilisateur"; items: NavItem[] };

/*
 * Droits des entrées (service requis, réservé au cabinet, espace) : pas ici, dans `@casier/core/routes`, la table
 * commune au serveur (proxy.ts) et au navigateur. Une entrée sans droit est masquée ; son adresse renvoie à l'accueil.
 */

/**
 * Chaque espace a sa propre navigation : la barre latérale n'affiche que celle de l'espace courant.
 * On entre dans l'espace utilisateur par « Paramètres » dans le menu de l'avatar.
 */
const SPACES: Space[] = [
  {
    id: "entreprise",
    items: [
      { href: "/", label: "home", icon: Home },
      { href: "/documents", label: "files", icon: FolderClosed },
      { href: "/emails", label: "emails", icon: Mail },
      { href: "/messagerie", label: "messaging", icon: MessagesSquare },
      { href: "/banque", label: "bankAccounts", icon: Banknote },
      { href: "/ventes", label: "sales", icon: ReceiptEuro },
      { href: "/articles", label: "articles", icon: Package },
      { href: "/achats", label: "purchases", icon: ShoppingCart },
      { href: "/journal-caisse", label: "cashJournal", icon: Calculator },
      {
        href: "/tableau-de-bord",
        label: "dashboard",
        icon: LayoutDashboard,
        other: true,
      },
      { href: "/demarches", label: "procedures", icon: Landmark, other: true },
      {
        href: "/parametres-entreprise",
        label: "companySettings",
        icon: Settings,
        settings: true,
      },
    ],
  },
  {
    id: "utilisateur",
    items: [
      { href: "/profil", label: "profile", icon: User },
      { href: "/notifications", label: "notifications", icon: Bell },
      { href: "/reglages-accueil", label: "homeSettings", icon: LayoutGrid },
      { href: "/reglages-emails", label: "emailSettings", icon: Mail },
      { href: "/reglages-messagerie", label: "messagingSettings", icon: MessagesSquare },
      { href: "/trousseau", label: "keychain", icon: KeyRound },
      { href: "/assistance", label: "support", icon: LifeBuoy },
      {
        href: "/gestion-actualites",
        label: "firmNews",
        icon: Newspaper,
      },
      {
        href: "/administration",
        label: "administration",
        icon: ShieldCheck,
      },
      {
        href: "/suivi-ouvertures",
        label: "onboarding",
        icon: FolderOpen,
      },
      { href: "/donnees-personnelles", label: "personalData", icon: Scale, legal: true },
      { href: "/informations-legales", label: "legalInfo", icon: Info, legal: true },
      { href: "/etat-systeme", label: "systemStatus", icon: Activity, test: true },
    ],
  },
];

export const NAV = SPACES.flatMap((space) => space.items);

export const isActivePath = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname.startsWith(href);

/** L'espace courant se déduit de la page affichée. */
export const spaceForPath = (pathname: string) =>
  SPACES.find((space) => space.items.some(({ href }) => isActivePath(pathname, href))) ?? SPACES[0];

export function AppSidebar() {
  const { t } = useTranslation(["shell", "common"]);
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();
  const { profile } = useProfile();
  // Sans espace utilisateur (invité), on reste sur l'espace entreprise, même sur une adresse de l'autre espace.
  const space = hasUserSpace(profile.role) ? spaceForPath(pathname) : SPACES[0]!;
  const staff = isStaff(profile.role);
  const company = useCurrentCompany();
  const { unreadCount: unreadMessages } = useMessagerie({ companyId: company.id });
  const { unreadCount: unreadEmails } = useEmails();
  const { can } = useServices();
  // Seules les entrées accessibles (`@casier/core/routes`) ; communes d'abord, puis (collaborateurs) celles du cabinet.
  const allowed = space.items.filter(
    (i) => canOpenRoute(i.href, profile.role, (s) => can(s)) && (!i.test || SESSION_TEST_TOOLS),
  );
  // Puis, à part, les entrées d'ordre légal (pour tous les rôles) et les outils de test (développement seulement).
  const groups: { id: string; label?: string; items: NavItem[] }[] = [
    {
      id: "commun",
      items: allowed.filter((i) => !isStaffRoute(i.href) && !i.legal && !i.other && !i.settings && !i.test),
    },
    { id: "cabinet", items: staff ? allowed.filter((i) => isStaffRoute(i.href)) : [] },
    { id: "autres", label: t("sidebar.otherServices"), items: allowed.filter((i) => i.other) },
    { id: "reglages", items: allowed.filter((i) => i.settings) },
    { id: "test", label: t("sidebar.testTools"), items: allowed.filter((i) => i.test) },
    { id: "legal", items: allowed.filter((i) => i.legal) },
  ].filter((g) => g.items.length);

  // Sur mobile, le panneau se referme après une navigation.
  useEffect(() => {
    setOpenMobile(false);
  }, [pathname, setOpenMobile]);

  return (
    <Sidebar collapsible="icon" variant="inset" className="print:hidden">
      <SidebarHeader>
        <SpaceHeader space={space.id} />
      </SidebarHeader>

      <SidebarContent>
        {groups.map((group, i) => (
          <Fragment key={`${space.id}-${group.id}`}>
            {i > 0 && <SidebarSeparator className="mx-4 w-auto" />}
            <SidebarGroup className="animate-in fade-in-0 slide-in-from-left-2 duration-300">
              {group.label && <SidebarGroupLabel>{group.label}</SidebarGroupLabel>}
              <SidebarMenu>
                {group.items.map(({ href, label: key, icon: Icon }) => {
                  const label = t(`nav.${key}`);
                  const active = isActivePath(pathname, href);
                  return (
                    <SidebarMenuItem key={href}>
                      <SidebarMenuButton
                        isActive={active}
                        tooltip={label}
                        render={<Link href={href} aria-current={active ? "page" : undefined} />}
                      >
                        <Icon />
                        <span>{label}</span>
                      </SidebarMenuButton>
                      {href === "/messagerie" && unreadMessages > 0 && (
                        <SidebarMenuBadge className="bg-primary text-primary-foreground rounded-full">
                          {unreadMessages}
                        </SidebarMenuBadge>
                      )}
                      {href === "/emails" && unreadEmails > 0 && (
                        <SidebarMenuBadge className="bg-primary text-primary-foreground rounded-full">
                          {unreadEmails}
                        </SidebarMenuBadge>
                      )}
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroup>
          </Fragment>
        ))}
      </SidebarContent>

      {/* En dehors de SidebarContent (la seule zone qui défile) : reste toujours collé en bas. */}
      <SidebarFooter className="shrink-0">
        {space.id === "utilisateur" && (
          <SidebarMenu className="animate-in fade-in-0 duration-300">
            <SidebarMenuItem>
              <SidebarMenuButton tooltip={t("sidebar.backToCompany")} render={<Link href="/" />}>
                <ArrowLeft />
                <span>{t("sidebar.backToCompany")}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        )}
        <SidebarMenu>
          <SidebarMenuItem>
            {/* Ouverte : texte centré (tronqué si trop étroit). Repliée : icône avec la version au survol. */}
            <SidebarMenuButton
              size="sm"
              tooltip={`v${APP_VERSION}`}
              render={<div aria-label={t("sidebar.version", { v: APP_VERSION })} />}
              className="text-sidebar-foreground/50 cursor-default justify-center tabular-nums hover:bg-transparent hover:text-sidebar-foreground/50 active:bg-transparent"
            >
              <Tag className="hidden group-data-[collapsible=icon]:block" />
              <span className="min-w-0 truncate text-center group-data-[collapsible=icon]:hidden">v{APP_VERSION}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
