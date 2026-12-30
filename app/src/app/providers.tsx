"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { useProfile } from "@casier/account/lib/profile-store";
import { DEFAULT_LOCALE, isLocale } from "@casier/core/i18n";
import { SESSION_EVENT } from "@casier/core/session";
import { Toaster } from "@casier/ui/components/sonner";
import { TooltipProvider } from "@casier/ui/components/tooltip";
import { LocaleProvider } from "@casier/ui/hooks/use-i18n";
// Textes de l'application et des écrans (espaces de noms i18next), avant le premier rendu.
import "@/i18n/registry";

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 10_000, refetchOnWindowFocus: true },
        },
      }),
  );

  // Changement de compte : les documents visibles ne sont plus les mêmes (dossier privé), on recharge tout.
  useEffect(() => {
    const reset = () => void client.resetQueries();
    window.addEventListener(SESSION_EVENT, reset);
    return () => window.removeEventListener(SESSION_EVENT, reset);
  }, [client]);

  return (
    <QueryClientProvider client={client}>
      <ProfileLocale>
        <TooltipProvider>{children}</TooltipProvider>
        <Toaster position="bottom-right" richColors closeButton duration={5_000} />
      </ProfileLocale>
    </QueryClientProvider>
  );
}

/** Langue de l'interface : celle du profil du compte connecté (ADR 0009). */
function ProfileLocale({ children }: { children: React.ReactNode }) {
  const { profile } = useProfile();
  // Valeur enregistrée inconnue (ancienne donnée) : français.
  return (
    <LocaleProvider locale={isLocale(profile.language) ? profile.language : DEFAULT_LOCALE}>{children}</LocaleProvider>
  );
}
