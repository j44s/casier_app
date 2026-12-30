"use client";

import { usePathname, useRouter } from "next/navigation";
import type * as React from "react";
import { useEffect, useSyncExternalStore } from "react";
import { toast } from "sonner";

import { AppSidebar, isActivePath, NAV, type NavLabel } from "@/components/shell/app-sidebar";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { AppActions } from "@/components/shell/app-actions";
import { UserMenu } from "@/components/shell/user-menu";
import { Separator } from "@casier/ui/components/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@casier/ui/components/sidebar";
import { hasSession, useProfile } from "@casier/account/lib/profile-store";
import { ACCESS_DENIED_PARAM, canOpenRoute, landingPath, routeRule } from "@casier/core/routes";
import { useServices } from "@casier/account/lib/access-store";
import { SessionWatcher } from "@casier/session-loader/ui/session-watcher";
import { SystemStatusBanner } from "@casier/system-status/ui/system-status-banner";
import { SystemStatusHeaderBadge } from "@casier/system-status/ui/system-status-header-badge";
import { SystemStatusIsland } from "@casier/system-status/ui/system-status-island";

const noopSubscribe = () => () => {};

/** Pages hors de la barre latérale, pour afficher leur titre dans la barre d'application. */
const EXTRA_PAGES: { href: string; label: NavLabel }[] = [{ href: "/actualites", label: "news" }];

/**
 * Structure des écrans connectés, sur le modèle de la sidebar shadcn/ui :
 * barre latérale repliable à gauche, puis une zone avec la barre d'application
 * et le contenu de la page. Sur mobile, la barre latérale s'ouvre par-dessus le contenu.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation(["shell", "common"]);
  const pathname = usePathname();
  const { profile } = useProfile();
  const router = useRouter();
  const { can } = useServices();
  const current =
    NAV.find(({ href }) => isActivePath(pathname, href)) ?? EXTRA_PAGES.find((p) => pathname.startsWith(p.href));

  // Écran interdit, même saisi dans l'adresse : retour à la page d'arrivée (l'accueil, les fichiers pour l'invité). Le serveur (proxy.ts) le fait déjà selon le
  // rôle ; ici, on applique en plus les droits personnels (services retirés dans l'administration).
  // Pas avant l'hydratation : le premier rendu utilise le compte par défaut du serveur (un collaborateur), pas celui
  // de la session, et refuserait à tort un écran réservé à un autre rôle (Comptes bancaires : adhérent).
  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const denied = hydrated && Boolean(routeRule(pathname)) && !canOpenRoute(pathname, profile.role, (s) => can(s));
  const landing = landingPath(profile.role, (s) => can(s));
  useEffect(() => {
    // L'accueil refusé (invité) n'est pas une erreur : arrivée sur sa page, sans message.
    if (denied) router.replace(pathname === "/" ? landing : `${landing}?${ACCESS_DENIED_PARAM}=refuse`);
  }, [denied, landing, pathname, router]);

  // Arrivée sans session (le serveur le vérifie déjà avec le cookie ; ici, la session du navigateur) : retour à la
  // connexion. Seulement à l'arrivée : la déconnexion et l'expiration ferment la session puis mènent elles-mêmes à la
  // connexion, après leur écran de transition.
  // Aussi au retour par « Précédent » sur une page restaurée telle quelle par le navigateur (cache d'historique).
  useEffect(() => {
    const check = () => {
      if (!hasSession()) router.replace("/login");
    };
    check();
    const onPageShow = (e: PageTransitionEvent) => e.persisted && check();
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, [router]);

  // Arrivée sur la page d'arrivée après un refus (serveur ou navigateur) : message, puis adresse nettoyée.
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has(ACCESS_DENIED_PARAM)) return;
    toast.error(t("header.accessDenied"), { id: "acces-refuse", description: t("header.accessDeniedDescription") });
    router.replace(pathname);
  }, [pathname, router, t]);

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="min-w-0">
        <header className="bg-background/85 print:hidden sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 border-b px-4 backdrop-blur md:rounded-t-xl">
          <SidebarTrigger className="-ml-1" aria-label={t("header.toggleMenu")} />
          <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
          <span className="min-w-0 flex-1 truncate text-sm font-medium">
            {current ? t(`nav.${current.label}`) : "Casier"}
          </span>
          {/* Pilule flottante (option D) centrée dans la barre d'application. */}
          <SystemStatusIsland />
          <SystemStatusHeaderBadge />
          <AppActions />
          <UserMenu />
        </header>
        <SystemStatusBanner className="mx-4 mt-3" />
        {/* Rien de l'écran interdit n'est affiché le temps de la redirection. */}
        {denied ? null : children}
      </SidebarInset>
      {/* Inactivité : avertissement, puis écran « Votre session a expiré » et retour à la connexion. */}
      <SessionWatcher />
    </SidebarProvider>
  );
}
