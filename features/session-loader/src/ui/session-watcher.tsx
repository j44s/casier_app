"use client";

import { TimerReset } from "lucide-react";
import { useEffect, useState } from "react";

import { useProfile } from "@casier/account/lib/profile-store";
import {
  ensureSessionTimer,
  formatRemaining,
  SESSION_IDLE_MINUTES,
  startSessionTimer,
  touchSession,
  useSessionExpiry,
} from "@casier/account/lib/session-expiry";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@casier/ui/components/alert-dialog";
import { Button } from "@casier/ui/components/button";
import { useTranslation } from "@casier/ui/hooks/use-i18n";

import { SessionExpiredLoader } from "./session-expired-loader";
import { SignOutLoader } from "./sign-out-loader";

/** Ce qui compte comme une activité (le défilement est écouté en phase de capture : tous les conteneurs). */
const ACTIVITY_EVENTS = ["pointerdown", "keydown", "wheel", "touchstart"] as const;

/**
 * Surveille l'inactivité dans les écrans connectés :
 * - chaque activité repousse l'expiration (`touchSession`) ;
 * - `SESSION_WARNING_SECONDS` avant la fin : avertissement avec compte à rebours (rester connecté ou se déconnecter) ;
 * - à l'expiration : écran « Votre session a expiré », puis la connexion.
 * Une fois l'expiration constatée, l'écran reste affiché jusqu'à la redirection, même si la session change entre-temps.
 */
export function SessionWatcher() {
  const { t } = useTranslation("session-loader");
  const { status, remaining } = useSessionExpiry();
  const { profile } = useProfile();
  /** Prénom figé au moment de l'expiration ou de la déconnexion (le profil change dès que la session est fermée). */
  const [ending, setEnding] = useState<{ kind: "expired" | "signout"; firstName: string } | null>(null);

  // Écran connecté sans décompte en cours : on le démarre (une seule fois, à l'arrivée).
  useEffect(() => ensureSessionTimer(), []);

  // Expiration constatée (ici ou dans un autre onglet) : on fige l'écran de fin.
  useEffect(() => {
    if (status === "expired" && !ending) setEnding({ kind: "expired", firstName: profile.firstName });
  }, [status, ending, profile.firstName]);

  // Activité : repousse l'expiration (ignorée pendant l'avertissement, voir touchSession).
  useEffect(() => {
    if (ending) return;
    const onActivity = () => touchSession();
    for (const e of ACTIVITY_EVENTS) window.addEventListener(e, onActivity, { passive: true });
    document.addEventListener("scroll", onActivity, { capture: true, passive: true });
    return () => {
      for (const e of ACTIVITY_EVENTS) window.removeEventListener(e, onActivity);
      document.removeEventListener("scroll", onActivity, { capture: true });
    };
  }, [ending]);

  if (ending?.kind === "expired") return <SessionExpiredLoader firstName={ending.firstName} />;
  if (ending?.kind === "signout") return <SignOutLoader firstName={ending.firstName} />;

  return (
    <AlertDialog open={status === "warning"}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia className="bg-amber-500/15 text-amber-600 dark:text-amber-400">
            <TimerReset />
          </AlertDialogMedia>
          <AlertDialogTitle>{t("warning.title")}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("warning.before", { minutes: SESSION_IDLE_MINUTES })}{" "}
            <span className="text-foreground font-semibold tabular-nums">
              {remaining === null ? "" : formatRemaining(remaining)}
            </span>
            {t("warning.after")}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <Button variant="outline" onClick={() => setEnding({ kind: "signout", firstName: profile.firstName })}>
            {t("warning.signOut")}
          </Button>
          <Button autoFocus onClick={startSessionTimer}>
            {t("warning.stay")}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
