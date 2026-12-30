"use client";

import { RotateCcw, Sparkles, Wifi, WifiOff } from "lucide-react";

import { Button } from "@casier/ui/components/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@casier/ui/components/card";
import { PageStack } from "@casier/ui/components/page-stack";
import { cn } from "@casier/ui/lib/utils";

import { useNoticeCopy } from "../../application/use-notice-copy";
import { useSystemStatus } from "../../application/use-system-status";
import { isIslandNotice } from "../../domain/status";
import { STATUS_VISUAL } from "../status-style";
import { SystemStatusBanner } from "../system-status-banner";
import { ActiveNoticesCard } from "./active-notices-card";
import { CustomNoticeForm } from "./custom-notice-form";
import { COMBINED_SCENARIO, ISLAND_SCENARIOS, SERVICE_SCENARIOS, type TestScenario } from "./scenarios";

type ScenarioCardProps = {
  scenario: TestScenario;
  active: boolean;
  actionLabel: string;
  onToggle: (scenario: TestScenario) => void;
};

function ScenarioCard({ scenario, active, actionLabel, onToggle }: ScenarioCardProps) {
  const { t } = useNoticeCopy();
  const primaryKind = scenario.notices[0]?.kind ?? "incident";
  const visual = STATUS_VISUAL[primaryKind];
  const Icon = visual.icon;

  return (
    <Card
      className={cn("transition-colors", {
        "border-primary/50 bg-primary/5": active,
      })}
    >
      <CardHeader className="gap-2 pb-3">
        <div className="flex items-start justify-between gap-2">
          <span className={cn("grid size-8 shrink-0 place-items-center rounded-full border", visual.surfaceClass)}>
            <Icon className="size-4" aria-hidden />
          </span>
          {active ? (
            <span className="bg-primary text-primary-foreground rounded-full px-2 py-0.5 text-[11px] font-medium">
              {t("test.active")}
            </span>
          ) : null}
        </div>
        <div className="grid gap-1">
          <CardTitle className="text-sm">{t(`test.scenarios.${scenario.id}.title`)}</CardTitle>
          <CardDescription className="text-xs leading-relaxed">
            {t(`test.scenarios.${scenario.id}.description`)}
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="mt-auto pt-0">
        <Button
          type="button"
          size="sm"
          variant={active ? "default" : "outline"}
          className="w-full"
          onClick={() => onToggle(scenario)}
        >
          {actionLabel}
        </Button>
      </CardContent>
    </Card>
  );
}

/**
 * Écran de test de l'état du système (espace utilisateur, développement uniquement).
 * Sépare explicitement la Dynamic Island (1 état global exclusif) des alertes de service (cumulables).
 */
export function SystemStatusTestPage() {
  const { notices, allNotices, dismissedIds, isOffline, report, clear, clearAll, dismiss, restoreDismissed } =
    useSystemStatus();
  const { t } = useNoticeCopy();

  const activeIds = new Set(allNotices.map((notice) => notice.id));
  const currentIsland = notices.find(isIslandNotice) ?? null;
  const hasDocumentsBanner = allNotices.some((notice) => notice.service === "documents");
  const activeServiceCount = allNotices.filter((notice) => !isIslandNotice(notice)).length;

  const isScenarioActive = (scenario: TestScenario) => scenario.notices.every((notice) => activeIds.has(notice.id));

  /** Dynamic Island : un seul état actif, activer un autre scénario remplace le précédent. */
  const toggleIslandScenario = (scenario: TestScenario) => {
    if (isScenarioActive(scenario)) {
      scenario.notices.forEach((notice) => clear(notice.id));
      return;
    }
    allNotices.filter(isIslandNotice).forEach((notice) => clear(notice.id));
    scenario.notices.forEach((notice) => report({ ...notice, startedAt: new Date().toISOString() }));
  };

  /** Alertes de service : cumulables dans la pastille d'en-tête et son popover. */
  const toggleServiceScenario = (scenario: TestScenario) => {
    if (isScenarioActive(scenario)) {
      scenario.notices.forEach((notice) => clear(notice.id));
      return;
    }
    scenario.notices.forEach((notice) => report({ ...notice, startedAt: new Date().toISOString() }));
  };

  const toggleCombined = () => {
    if (isScenarioActive(COMBINED_SCENARIO)) {
      COMBINED_SCENARIO.notices.forEach((notice) => clear(notice.id));
      return;
    }
    allNotices.filter(isIslandNotice).forEach((notice) => clear(notice.id));
    COMBINED_SCENARIO.notices.forEach((notice) => report({ ...notice, startedAt: new Date().toISOString() }));
  };

  const combinedActive = isScenarioActive(COMBINED_SCENARIO);

  return (
    <PageStack>
      <div className="grid page-container gap-8 py-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="grid gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold">{t("test.title")}</h1>
              <span className="bg-muted text-muted-foreground rounded border border-dashed px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase">
                {t("test.badge")}
              </span>
            </div>
            <p className="text-muted-foreground max-w-2xl text-sm">{t("test.description")}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-muted text-muted-foreground rounded-full px-3 py-1 text-xs font-medium tabular-nums">
              {t("test.activeCount", { count: allNotices.length })}
            </span>
            <Button type="button" size="sm" variant={combinedActive ? "default" : "outline"} onClick={toggleCombined}>
              <Sparkles /> {combinedActive ? t("test.deactivateCombined") : t("test.scenarios.combined.title")}
            </Button>
            <Button type="button" variant="outline" size="sm" disabled={allNotices.length === 0} onClick={clearAll}>
              <RotateCcw /> {t("test.resetAll")}
            </Button>
          </div>
        </div>

        {/* Bloc 1 : Dynamic Island (1 seul état global affiché à la fois). */}
        <section className="grid gap-4 rounded-xl border p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="grid gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold">{t("test.islandSection.title")}</h2>
                <span className="bg-muted text-muted-foreground rounded-full px-2.5 py-0.5 text-[11px] font-medium">
                  {t("test.islandSection.singleStateBadge")}
                </span>
              </div>
              <p className="text-muted-foreground text-sm">{t("test.islandSection.description")}</p>
            </div>
            <span
              className={cn(
                "rounded-full border px-2.5 py-0.5 text-xs font-medium",
                { "border-border bg-muted text-muted-foreground": !currentIsland },
                currentIsland && STATUS_VISUAL[currentIsland.kind].surfaceClass,
              )}
            >
              {currentIsland
                ? t("test.islandSection.current", { label: t(`kinds.${currentIsland.kind}.label`) })
                : t("test.islandSection.idle")}
            </span>
          </div>

          <div className="bg-muted/40 flex flex-wrap items-center gap-2 rounded-lg border border-dashed px-3 py-2 text-xs text-muted-foreground">
            <span
              className={cn("inline-flex items-center gap-1.5 font-medium", {
                "text-rose-700 dark:text-rose-400": isOffline,
                "text-emerald-700 dark:text-emerald-400": !isOffline,
              })}
            >
              {isOffline ? (
                <WifiOff className="size-3.5 shrink-0" aria-hidden />
              ) : (
                <Wifi className="size-3.5 shrink-0" aria-hidden />
              )}
              {isOffline ? t("test.islandSection.networkOffline") : t("test.islandSection.networkOnline")}
            </span>
            <span aria-hidden>·</span>
            <span>{t("test.islandSection.ruleCentered")}</span>
            <span aria-hidden>·</span>
            <span>{t("test.islandSection.ruleFitContent")}</span>
            <span aria-hidden>·</span>
            <span>{t("test.islandSection.ruleSingle")}</span>
            <span aria-hidden>·</span>
            <span>{t("test.islandSection.ruleAnimated")}</span>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {ISLAND_SCENARIOS.map((scenario) => {
              const active = isScenarioActive(scenario);
              return (
                <ScenarioCard
                  key={scenario.id}
                  scenario={scenario}
                  active={active}
                  actionLabel={active ? t("test.deactivate") : currentIsland ? t("test.replace") : t("test.activate")}
                  onToggle={toggleIslandScenario}
                />
              );
            })}
          </div>
        </section>

        {/* Bloc 2 : Alertes de service (pastille d'en-tête + popover + encart local). */}
        <section className="grid gap-4 rounded-xl border p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="grid gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold">{t("test.servicesSection.title")}</h2>
                <span className="bg-muted text-muted-foreground rounded-full px-2.5 py-0.5 text-[11px] font-medium tabular-nums">
                  {t("test.servicesSection.activeBadge", { count: activeServiceCount })}
                </span>
              </div>
              <p className="text-muted-foreground text-sm">{t("test.servicesSection.description")}</p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {SERVICE_SCENARIOS.map((scenario) => {
              const active = isScenarioActive(scenario);
              return (
                <ScenarioCard
                  key={scenario.id}
                  scenario={scenario}
                  active={active}
                  actionLabel={active ? t("test.deactivate") : t("test.activate")}
                  onToggle={toggleServiceScenario}
                />
              );
            })}
          </div>

          <div className="grid gap-2 border-t pt-4">
            <div className="grid gap-0.5">
              <h3 className="text-sm font-semibold">{t("test.scopedPreview.title")}</h3>
              <p className="text-muted-foreground text-xs">{t("test.scopedPreview.description")}</p>
            </div>
            {hasDocumentsBanner ? (
              <SystemStatusBanner service="documents" />
            ) : (
              <p className="text-muted-foreground rounded-lg border border-dashed px-4 py-4 text-center text-xs">
                {t("test.scopedPreview.empty")}
              </p>
            )}
          </div>
        </section>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
          <CustomNoticeForm onPublish={report} />

          <ActiveNoticesCard
            allNotices={allNotices}
            dismissedIds={dismissedIds}
            onDismiss={dismiss}
            onRestore={restoreDismissed}
            onRemove={clear}
          />
        </div>
      </div>
    </PageStack>
  );
}
