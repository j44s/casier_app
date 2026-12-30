"use client";

import { useQueryClient } from "@tanstack/react-query";
import { LogIn } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { signOut } from "@casier/account/lib/profile-store";
import { SESSION_IDLE_MINUTES } from "@casier/account/lib/session-expiry";
import type { Locale } from "@casier/core/i18n";
import { Button } from "@casier/ui/components/button";

import { type LoaderStep, SessionLoader } from "./session-loader";
import { useFrozenTranslation } from "./use-frozen-translation";

/** Adresse de la connexion après expiration : la page affiche un bandeau « session expirée ». */
const EXPIRED_LOGIN_URL = "/login?session=expiree";
/** Temps laissé pour lire l'écran final avant la redirection. */
const REDIRECT_SECONDS = 5;

/**
 * Transition de fin de session pour inactivité, en deux étapes (nettoyage, redirection) puis la validation : vide le
 * cache et ferme la session, prépare la connexion, puis annonce la redirection avec un compte à rebours (ou tout de
 * suite, avec « Se reconnecter maintenant »).
 * `firstName` est lu à l'ouverture : une fois la session fermée, le profil n'est plus celui de l'utilisateur.
 */
export function SessionExpiredLoader({ firstName }: { firstName: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { t, locale } = useFrozenTranslation();
  const [steps] = useState<LoaderStep[]>(() => [
    {
      label: t("expired.steps.clean"),
      run: async () => {
        await queryClient.cancelQueries();
        queryClient.clear();
        signOut();
      },
      ms: 1000,
    },
    { label: t("expired.steps.redirect"), run: () => router.prefetch(EXPIRED_LOGIN_URL), ms: 800 },
  ]);
  const leave = () => router.replace(EXPIRED_LOGIN_URL);

  return (
    <SessionLoader
      tone="expired"
      title={t("expired.title")}
      subtitle={t("expired.subtitle", { name: firstName, minutes: SESSION_IDLE_MINUTES })}
      steps={steps}
      doneLabel={t("expired.done")}
      holdMs={REDIRECT_SECONDS * 1000}
      footer={<RedirectCountdown seconds={REDIRECT_SECONDS} onNow={leave} lng={locale} />}
      // replace : « Précédent » ne ramène pas sur une page de la session fermée.
      onDone={leave}
    />
  );
}

/**
 * « Redirection vers la connexion dans 5 s », barre qui se vide, et bouton pour y aller tout de suite.
 * `lng` : langue figée à l'ouverture de l'écran (monté après la fermeture de la session).
 */
function RedirectCountdown({ seconds, onNow, lng }: { seconds: number; onNow: () => void; lng: Locale }) {
  const { t } = useFrozenTranslation(lng);
  const [left, setLeft] = useState(seconds);
  const [draining, setDraining] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setDraining(true));
    const id = setInterval(() => setLeft((s) => Math.max(s - 1, 0)), 1000);
    return () => {
      cancelAnimationFrame(frame);
      clearInterval(id);
    };
  }, []);

  return (
    <div className="bg-muted/50 grid gap-3 rounded-xl border p-4 text-center">
      <p className="text-sm">
        {t("expired.redirectBefore")}{" "}
        <span className="font-semibold tabular-nums">{t("expired.redirectSeconds", { seconds: left })}</span>
        {t("expired.redirectAfter")}
      </p>
      <div className="bg-muted h-1 overflow-hidden rounded-full" aria-hidden>
        <div
          className="h-full rounded-full bg-amber-500 ease-linear"
          style={{
            width: draining ? "0%" : "100%",
            transition: `width ${seconds}s linear`,
          }}
        />
      </div>
      <Button onClick={onNow} className="w-full">
        <LogIn /> {t("expired.reconnect")}
      </Button>
    </div>
  );
}
