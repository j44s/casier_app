"use client";

import { RotateCcw } from "lucide-react";
import { useMemo, useSyncExternalStore } from "react";
import { toast } from "sonner";

import { UserAvatar } from "@casier/account/components/user-avatar";
import { fullNameOf, useProfile } from "@casier/account/lib/profile-store";
import { Button } from "@casier/ui/components/button";
import { Card } from "@casier/ui/components/card";
import { ChoiceCards } from "@casier/ui/custom/choice-cards";
import { intlLocale } from "@casier/core/i18n";
import { useLocale, useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { contactById } from "../application/use-messagerie";
import { useMessageriePreferences, useReadingDirection } from "../application/use-messagerie-preferences";
import type { Message } from "../domain/conversation";
import { DEFAULT_PREFERENCES, type MessageLayout, type ReadingDirection } from "../domain/preferences";
import { ContactAvatar } from "./contact-avatar";
import { MessageList } from "./message-list";

const nadia = contactById("nadia")!;

/** Schéma d'une disposition : barres alignées comme le seraient les bulles. */
function LayoutSketch({ layout, direction }: { layout: MessageLayout; direction: ReadingDirection }) {
  const rows: { mine: boolean; w: string }[] = [
    { mine: false, w: "w-3/5" },
    { mine: true, w: "w-1/2" },
    { mine: false, w: "w-2/5" },
  ];
  return (
    <div dir={direction} className="bg-muted/50 grid gap-1.5 rounded-lg p-3" aria-hidden>
      {rows.map((r, i) => {
        const atEnd = r.mine && layout === "split";
        return (
          <div key={i} className={cn("flex items-center gap-1.5", atEnd && "flex-row-reverse")}>
            <span
              className={cn("size-3 shrink-0 rounded-full", {
                "bg-primary/60": r.mine,
                "bg-muted-foreground/40": !r.mine,
              })}
            />
            <span
              className={cn("h-3 rounded-full", r.w, { "bg-primary": r.mine, "bg-muted-foreground/25": !r.mine })}
            />
          </div>
        );
      })}
    </div>
  );
}

const useMounted = () =>
  useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

/** Réglages d'affichage : disposition des messages et sens de lecture, avec aperçu. */
export function PreferencesPanel() {
  const { t } = useTranslation("messagerie");
  const locale = useLocale();
  const { preferences, update, reset } = useMessageriePreferences();
  const { profile } = useProfile();
  const mounted = useMounted();

  // Aperçu : quelques messages d'exemple (heures calculées dans le navigateur seulement).
  const sample = useMemo<Message[]>(() => {
    if (!mounted) return [];
    const at = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
    const msg = (id: string, author: string, minutes: number, text: string): Message => ({
      id,
      author,
      text,
      at: at(minutes),
      attachments: [],
      ...(author === "me" ? { read: true } : {}),
    });
    return [
      msg("p1", "nadia", 12, t("preferences.sample.request")),
      msg("p2", "me", 9, t("preferences.sample.reply", { name: nadia.name.split(" ")[0] })),
      msg("p3", "me", 8, t("preferences.sample.followUp")),
      msg("p4", "nadia", 5, t("preferences.sample.thanks")),
    ];
  }, [mounted, t]);

  const save = (patch: Parameters<typeof update>[0]) => {
    update(patch);
    toast.success(t("preferences.saved"));
  };

  const isDefault = preferences.layout === DEFAULT_PREFERENCES.layout;
  // Sens de lecture : celui de la langue du navigateur (pas de réglage).
  const { language, direction } = useReadingDirection();
  const languageName = (() => {
    try {
      return new Intl.DisplayNames([intlLocale(locale)], { type: "language" }).of(language) ?? language;
    } catch {
      return language;
    }
  })();

  return (
    <div className="grid content-start gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1">
          <h2 className="text-lg font-semibold">{t("preferences.title")}</h2>
          <p className="text-muted-foreground text-sm">{t("preferences.description")}</p>
        </div>
        <Button
          variant="outline"
          disabled={isDefault}
          onClick={() => {
            reset();
            toast.success(t("preferences.resetDone"));
          }}
        >
          <RotateCcw /> {t("preferences.reset")}
        </Button>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
        <div className="grid gap-6">
          <Card className="gap-4 px-5 py-5">
            <div className="grid gap-1">
              <h2 className="font-semibold">{t("preferences.layout")}</h2>
              <p className="text-muted-foreground text-sm">{t("preferences.layoutDescription")}</p>
            </div>
            <ChoiceCards
              label={t("preferences.layout")}
              value={preferences.layout}
              onChange={(layout) => save({ layout })}
              options={[
                {
                  value: "split",
                  title: t("preferences.split"),
                  description: t("preferences.splitDescription"),
                  sketch: <LayoutSketch layout="split" direction={direction} />,
                },
                {
                  value: "start",
                  title: t("preferences.start"),
                  description: t("preferences.startDescription"),
                  sketch: <LayoutSketch layout="start" direction={direction} />,
                },
              ]}
            />
            <p className="text-muted-foreground text-xs">
              {t("preferences.direction", { context: direction, language: languageName })}
            </p>
          </Card>
        </div>

        <Card className="gap-4 px-5 py-5 lg:sticky lg:top-20">
          <h2 className="font-semibold">{t("preferences.preview")}</h2>
          <div className="bg-background rounded-lg border p-4">
            <MessageList
              messages={sample}
              isMine={(m) => m.author === "me"}
              authorOf={(m) =>
                m.author === "me"
                  ? {
                      name: fullNameOf(profile),
                      avatar: <UserAvatar className="size-8" fallbackClassName="text-[11px]" />,
                    }
                  : { name: nadia.name, avatar: <ContactAvatar contact={nadia} className="size-8 text-[11px]" /> }
              }
              preferences={preferences}
            />
          </div>
        </Card>
      </div>
    </div>
  );
}
