import { TrendingUp } from "lucide-react";
import { KpiCard, NairaIcon } from "@/components/dashboard/KpiCard";
import { RevenueTrendChart } from "@/components/dashboard/RevenueTrendChart";
import {
  FAMILY_LEGEND_ORDER,
  GENDER_LEGEND_ORDER,
  familySlices,
  genderSlices,
} from "@/components/dashboard/DashboardView";
import { SpiderPie } from "@/components/dashboard/SpiderPie";
import { TopProducts } from "@/components/dashboard/TopProducts";
import type { AnalyticsData } from "@/lib/analytics-types";
import { DASHBOARD_RANGES } from "@/lib/dashboard-types";
import { formatCompact } from "@/lib/format";
import { PeriodSelect } from "./PeriodSelect";
import { SalesTrendChart } from "./SalesTrendChart";
import { YearSelect } from "./YearSelect";

export function AnalyticsView({ data }: { data: AnalyticsData }) {
  const range = DASHBOARD_RANGES.find((r) => r.value === data.range) ?? DASHBOARD_RANGES[2];
  const { kpis } = data;
  const unitsSold = data.genderBreakdown.reduce((sum, slice) => sum + slice.value, 0);

  const yearPicker = (
    <YearSelect
      year={data.year}
      years={data.years}
      range={data.range}
      currentYear={data.currentYear}
    />
  );

  return (
    <div className="px-4 pb-10 pt-[30px] sm:px-6 lg:px-7">
      <div className="mb-[26px] flex flex-wrap items-center justify-between gap-4 px-1">
        <h2 className="text-[17px] text-[#1b1b1b]">Get Detailed Insight on Business Performance</h2>
        <PeriodSelect range={data.range} year={data.year} currentYear={data.currentYear} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-6 min-[1380px]:gap-24">
        <KpiCard
          icon={<NairaIcon />}
          label="Total Revenue"
          value={formatCompact(kpis.revenue.value)}
          changePct={kpis.revenue.changePct}
          windowLabel={range.windowLabel}
        />
        <KpiCard
          icon={<NairaIcon />}
          label="Avg. Order Value"
          value={formatCompact(kpis.avgOrderValue.value)}
          changePct={kpis.avgOrderValue.changePct}
          windowLabel={range.windowLabel}
        />
        <KpiCard
          icon={<TrendingUp strokeWidth={1.75} />}
          iconTone="text-positive"
          label="Growth Trend"
          value={kpis.growthPct == null ? "—" : `${Math.round(kpis.growthPct)}%`}
          footnote={
            kpis.growthPct == null
              ? "No earlier sales to compare"
              : `Sales vs previous ${range.windowLabel}`
          }
        />
      </div>

      <div className="mt-[46px] space-y-6">
        <SalesTrendChart data={data.monthly} year={data.year} action={yearPicker} />
        <RevenueTrendChart data={data.monthly} action={yearPicker} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2 min-[1380px]:gap-x-[72px]">
        <TopProducts products={data.topProducts} />
        <div className="flex min-w-0 flex-col gap-6">
          <SpiderPie
            title={`Total Sales ${range.titleSuffix}`}
            slices={genderSlices(data.genderBreakdown)}
            centerLabel={unitsSold > 0 ? String(unitsSold) : undefined}
            legendOrder={GENDER_LEGEND_ORDER}
          />
          <SpiderPie
            title="Sales by Fragrance Family"
            slices={familySlices(data.familyBreakdown)}
            legendOrder={FAMILY_LEGEND_ORDER}
          />
        </div>
      </div>
    </div>
  );
}
