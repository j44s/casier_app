"use client";

import { Lock } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { useVaultSecurity } from "../application/use-vault-security";
import { SESSION_MINUTES, SESSION_MS } from "../domain/security";
import { CodeReset } from "./code-reset";
import { UnlockScreen } from "./unlock-screen";

const ACTIVITY = ["pointerdown", "keydown", "wheel", "touchstart"] as const;

/**
 * Porte du trousseau : saisie du code (code de démonstration au départ), réinitialisation,
 * puis le contenu tant que la session est active (verrouillage après 15 min sans activité).
 * `children` reçoit le minuteur de session et l'action de verrouillage, pour les afficher dans l'en-tête.
 */
export function VaultGate({
  accountId,
  email,
  header,
  children,
}: {
  accountId: string;
  email: string;
  /** En-tête de la page, affiché au-dessus des écrans verrouillés. */
  header: React.ReactNode;
  children: (session: { timer: React.ReactNode; lock: () => void }) => React.ReactNode;
}) {
  const { t } = useTranslation("trousseau");
  const announceSession = () =>
    toast.info(t("session.announce", { minutes: SESSION_MINUTES }), {
      id: "trousseau-session",
      description: t("session.announceText"),
    });
  const { state, setCode, verify, touch, lock, refresh } = useVaultSecurity(accountId);
  const [mode, setMode] = useState<"code" | "reset">("code");
  /** Le code vient d'être accepté : on laisse le cadenas s'ouvrir avant d'afficher le contenu. */
  const [opening, setOpening] = useState(false);
  const unlocked = Boolean(state?.activeAt) && !opening && mode === "code";

  // Session ouverte : l'activité repousse le verrouillage (au plus une écriture toutes les 5 s),
  // et on vérifie chaque seconde si le délai est dépassé.
  const lastTouch = useRef(0);
  useEffect(() => {
    if (!unlocked) return;
    const onActivity = () => {
      if (Date.now() - lastTouch.current < 5000) return;
      lastTouch.current = Date.now();
      touch();
    };
    ACTIVITY.forEach((e) => window.addEventListener(e, onActivity, { passive: true }));
    const tick = setInterval(refresh, 1000);
    return () => {
      ACTIVITY.forEach((e) => window.removeEventListener(e, onActivity));
      clearInterval(tick);
    };
  }, [unlocked, touch, refresh]);

  // Verrouillage automatique : notification si l'utilisateur regardait ailleurs.
  const wasUnlocked = useRef(false);
  useEffect(() => {
    if (wasUnlocked.current && !state?.activeAt && state?.lockReason === "expired") {
      toast.warning(t("session.locked"), {
        id: "trousseau-expired",
        description: t("session.expiredText", { minutes: SESSION_MINUTES }),
      });
    }
    wasUnlocked.current = Boolean(state?.activeAt);
  }, [state?.activeAt, state?.lockReason, t]);

  if (!state) {
    return (
      <Panel header={header}>
        <div className="grid justify-items-center gap-5 py-6" aria-busy="true" aria-label={t("page.loading")}>
          <span className="bg-muted size-28 animate-pulse rounded-full" />
          <span className="bg-muted h-7 w-56 animate-pulse rounded-md" />
          <span className="bg-muted h-14 w-96 max-w-full animate-pulse rounded-xl" />
        </div>
      </Panel>
    );
  }

  if (unlocked) {
    return children({
      timer: <SessionTimer activeAt={state.activeAt!} />,
      lock: () => {
        lock("manual");
        toast.success(t("session.locked"));
      },
    });
  }

  return (
    <Panel header={header}>
      {mode === "reset" ? (
        <CodeReset
          email={email}
          onCancel={() => setMode("code")}
          onSave={setCode}
          onDone={() => {
            setMode("code");
            announceSession();
          }}
        />
      ) : (
        <UnlockScreen
          reason={state.lockReason}
          attemptsLeft={state.attemptsLeft}
          verify={async (code) => {
            setOpening(true);
            const result = await verify(code);
            if (result === "ok") {
              setTimeout(() => {
                setOpening(false);
                announceSession();
              }, 700);
            } else setOpening(false);
            return result;
          }}
          onForgot={() => setMode("reset")}
        />
      )}
    </Panel>
  );
}

function Panel({ header, children }: { header: React.ReactNode; children: React.ReactNode }) {
  return (
    <>
      {header}
      <section className="bg-card relative overflow-hidden rounded-2xl border px-6 py-12 sm:px-10">
        {/* Fond discret : grille de points qui s'estompe vers les bords. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)] opacity-40"
          style={{
            backgroundImage: "radial-gradient(var(--border) 1px, transparent 1px)",
            backgroundSize: "18px 18px",
          }}
        />
        <div className="relative">{children}</div>
      </section>
    </>
  );
}

/** Temps restant avant le verrouillage automatique ; passe à l'orange dans la dernière minute. */
function SessionTimer({ activeAt }: { activeAt: number }) {
  const { t } = useTranslation("trousseau");
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const left = Math.max(0, SESSION_MS - (now - activeAt));
  const minutes = Math.floor(left / 60_000);
  const seconds = Math.floor((left % 60_000) / 1000);
  const soon = left < 60_000;
  return (
    <span
      className={cn("flex h-9 items-center gap-2 rounded-lg border px-3 text-sm tabular-nums transition-colors", {
        "animate-pulse border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300": soon,
        "text-muted-foreground": !soon,
      })}
      title={t("session.timerHint")}
    >
      <Lock className="size-3.5" />
      <span className="hidden sm:inline">{t("session.lockIn")}</span>
      {minutes}:{String(seconds).padStart(2, "0")}
    </span>
  );
}
