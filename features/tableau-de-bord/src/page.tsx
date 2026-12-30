"use client";

import { Upload } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { useCurrentCompany } from "@casier/account/lib/current-company";
import { Button } from "@casier/ui/components/button";
import { PageStack } from "@casier/ui/components/page-stack";
import { Skeleton } from "@casier/ui/components/skeleton";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { useDashboard } from "./application/use-dashboard";
import { ChartCard, VizRoot } from "./ui/chart-kit";
import { AreaChart } from "./ui/charts/area-chart";
import { CalendarHeatmap } from "./ui/charts/calendar-heatmap";
import { DivergingBars } from "./ui/charts/diverging-bars";
import { GroupedBars } from "./ui/charts/grouped-bars";
import { KpiTile } from "./ui/charts/kpi-tile";
import { OrdinalColumns } from "./ui/charts/ordinal-columns";
import { RadialMeter } from "./ui/charts/radial-meter";
import { RankedBars } from "./ui/charts/ranked-bars";
import { SegmentedBar } from "./ui/charts/segmented-bar";
import { useFormats } from "./ui/use-formats";

const PERIODS = [3, 6, 12] as const;
type Period = (typeof PERIODS)[number];

/**
 * Tableau de bord de l'entreprise courante (données fictives, stables par entreprise) :
 * indicateurs, trésorerie, chiffre d'affaires et charges, écart avec l'an dernier, répartition des charges,
 * principaux clients, délais de paiement, pièces déposées et tenue comptable. Graphiques animés à l'apparition
 * et au changement de période (sauf si l'utilisateur a demandé de réduire les animations).
 */
export default function TableauDeBordPage() {
  const { t } = useTranslation(["tableau-de-bord", "common"]);
  const { dayMonth } = useFormats();
  const company = useCurrentCompany();
  const [period, setPeriod] = useState<Period>(12);
  // Calculé dans le navigateur seulement (mois et dates relatifs au jour) : squelette en attendant.
  const data = useDashboard(company.id);

  if (!data)
    return (
      <PageStack>
        <div className="grid page-container gap-6 py-8">
          <Skeleton className="h-8 w-60" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-32 rounded-xl" />
            ))}
          </div>
          <Skeleton className="h-80 rounded-xl" />
        </div>
      </PageStack>
    );

  const current = data.months.slice(-period);
  const previous = data.months.slice(-2 * period, -period);
  const sum = (list: typeof current, f: (m: (typeof current)[number]) => number) => list.reduce((s, m) => s + f(m), 0);
  const revenue = sum(current, (m) => m.revenue);
  const expenses = sum(current, (m) => m.expenses);
  const hint = t("kpi.vsPrevious", { count: period });
  // Les graphiques sont remontés à chaque changement de période ou d'entreprise : leur animation d'entrée rejoue.
  const k = `${company.id}-${period}`;

  return (
    <PageStack>
      <VizRoot className="grid page-container gap-6 py-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="grid gap-1">
            <h1 className="text-2xl font-semibold">{t("page.title")}</h1>
            <p className="text-muted-foreground text-sm">
              {t("page.description", { company: company.name, date: dayMonth(data.lastUpdate) })}
            </p>
          </div>
          {/* Filtre unique, au-dessus de tous les graphiques. */}
          <div role="radiogroup" aria-label={t("page.period")} className="bg-muted inline-flex rounded-lg p-1">
            {PERIODS.map((p) => (
              <button
                key={p}
                type="button"
                role="radio"
                aria-checked={period === p}
                onClick={() => setPeriod(p)}
                className={cn("rounded-md px-3 py-1 text-sm transition-colors", {
                  "bg-background font-medium shadow-sm": period === p,
                  "text-muted-foreground hover:text-foreground": period !== p,
                })}
              >
                {t("page.months", { count: p })}
              </button>
            ))}
          </div>
        </div>

        {/* ---------- indicateurs ---------- */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiTile
            label={t("kpi.revenue")}
            value={revenue}
            previous={sum(previous, (m) => m.revenue)}
            spark={current.map((m) => m.revenue)}
            hint={hint}
          />
          <KpiTile
            label={t("kpi.expenses")}
            value={expenses}
            previous={sum(previous, (m) => m.expenses)}
            spark={current.map((m) => m.expenses)}
            upIsGood={false}
            hint={hint}
          />
          <KpiTile
            label={t("kpi.result")}
            value={revenue - expenses}
            previous={sum(previous, (m) => m.revenue - m.expenses)}
            spark={current.map((m) => m.revenue - m.expenses)}
            hint={hint}
          />
          <KpiTile
            label={t("kpi.cash")}
            value={current[current.length - 1]!.cash}
            previous={previous[previous.length - 1]!.cash}
            spark={current.map((m) => m.cash)}
            hint={t("kpi.vsAgo", { count: period })}
          />
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          <ChartCard title={t("cards.cash.title")} subtitle={t("cards.cash.subtitle")}>
            <AreaChart key={k} months={current} />
          </ChartCard>
          <ChartCard title={t("cards.revenueExpenses.title")} subtitle={t("cards.revenueExpenses.subtitle")}>
            <GroupedBars key={k} months={current} />
          </ChartCard>
        </div>

        <div className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <ChartCard title={t("cards.lastYear.title")} subtitle={t("cards.lastYear.subtitle")}>
            <DivergingBars key={k} months={current} />
          </ChartCard>
          <ChartCard title={t("cards.expenses.title")} subtitle={t("cards.expenses.subtitle")}>
            <SegmentedBar
              key={company.id}
              shares={data.expenseBreakdown.map((s) => ({ label: t(`expenseCategories.${s.id}`), value: s.value }))}
            />
          </ChartCard>
        </div>

        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          <ChartCard title={t("cards.clients.title")} subtitle={t("cards.clients.subtitle")}>
            <RankedBars key={company.id} items={data.topClients.map((c) => ({ label: c.id, value: c.value }))} />
          </ChartCard>
          <ChartCard title={t("cards.delays.title")} subtitle={t("cards.delays.subtitle")}>
            <OrdinalColumns
              key={company.id}
              items={data.paymentDelays.map((d) => ({ label: t(`paymentDelays.${d.id}`), value: d.value }))}
            />
          </ChartCard>
          <ChartCard
            title={t("cards.bookkeeping.title")}
            subtitle={t("cards.bookkeeping.subtitle")}
            className="md:col-span-2 xl:col-span-1"
          >
            <RadialMeter key={company.id} value={data.bookkeeping} label={t("cards.bookkeeping.hint")} />
            <Button variant="outline" className="w-fit" render={<Link href="/documents" />} nativeButton={false}>
              <Upload /> {t("page.upload")}
            </Button>
          </ChartCard>
        </div>

        <ChartCard title={t("cards.uploads.title")} subtitle={t("cards.uploads.subtitle")}>
          <CalendarHeatmap key={company.id} days={data.uploads} />
        </ChartCard>
      </VizRoot>
    </PageStack>
  );
}
