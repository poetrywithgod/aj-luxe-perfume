import { Truck, Users } from "lucide-react";
import {
  DASHBOARD_RANGES,
  type BreakdownSlice,
  type DashboardData,
} from "@/lib/dashboard-types";
import { formatCompact } from "@/lib/format";
import { KpiCard, NairaIcon } from "./KpiCard";
import { RangeTabs } from "./RangeTabs";
import { RecentOrders } from "./RecentOrders";
import { RevenueTrendChart } from "./RevenueTrendChart";
import { SalesOrdersChart } from "./SalesOrdersChart";
import { SpiderPie, type PieSlice } from "./SpiderPie";
import { TopProducts } from "./TopProducts";

const GENDER_STYLE: Record<string, { callout: string; legend: string; color: string }> = {
  Male: { callout: "Male Fragrance", legend: "Male", color: "#0a7cf2" },
  Female: { callout: "Female Fragrance", legend: "Female", color: "#e62e8c" },
  Unisex: { callout: "Unisex Fragrance", legend: "Unisex", color: "#ff9553" },
  Children: { callout: "Children Fragrance", legend: "Children", color: "#f4c430" },
  Unspecified: { callout: "Unspecified", legend: "Unspecified", color: "#b8b2bd" },
};

export const GENDER_LEGEND_ORDER = ["Male", "Female", "Unisex", "Children", "Unspecified"] as const;
export const FAMILY_LEGEND_ORDER = [
  "Floral",
  "Oud/Woody",
  "Oriental",
  "Fresh/Citrus",
  "Fruity",
  "Gourmand",
  "Other",
] as const;

const FAMILY_COLOR: Record<string, string> = {
  Gourmand: "#a0620a",
  "Oud/Woody": "#944312",
  Oriental: "#f5a00b",
  "Fresh/Citrus": "#08d9f5",
  Fruity: "#ff6e80",
  Floral: "#f06eb9",
  Other: "#b8b2bd",
};

export function genderSlices(breakdown: BreakdownSlice[]): PieSlice[] {
  return breakdown.map(({ key, value }) => {
    const style = GENDER_STYLE[key] ?? GENDER_STYLE.Unspecified;
    return { key, value, ...style };
  });
}

export function familySlices(breakdown: BreakdownSlice[]): PieSlice[] {
  return breakdown.map(({ key, value }) => ({
    key,
    value,
    callout: key,
    legend: key,
    color: FAMILY_COLOR[key] ?? FAMILY_COLOR.Other,
  }));
}

export function DashboardView({ data }: { data: DashboardData }) {
  const range = DASHBOARD_RANGES.find((r) => r.value === data.range) ?? DASHBOARD_RANGES[2];
  const { kpis } = data;
  const unitsSold = data.genderBreakdown.reduce((sum, slice) => sum + slice.value, 0);

  return (
    <div className="px-4 pb-10 pt-[30px] sm:px-6 lg:px-7">
      <div className="mb-[26px] flex flex-wrap items-center justify-between gap-4 px-1">
        <h2 className="text-[17px] text-[#1b1b1b]">
          Welcome back! Here is your business review
        </h2>
        <RangeTabs value={data.range} />
      </div>

      <div className="grid grid-cols-2 gap-4 min-[1280px]:grid-cols-4 min-[1280px]:gap-6 min-[1380px]:gap-24">
        <KpiCard
          icon={<NairaIcon />}
          label="Total Sales"
          value={formatCompact(kpis.totalSales.value)}
          changePct={kpis.totalSales.changePct}
          windowLabel={range.windowLabel}
        />
        <KpiCard
          icon={<NairaIcon />}
          label="Total Orders"
          value={formatCompact(kpis.totalOrders.value)}
          changePct={kpis.totalOrders.changePct}
          windowLabel={range.windowLabel}
        />
        <KpiCard
          icon={<Users strokeWidth={1.75} />}
          label="Total Customer"
          value={formatCompact(kpis.totalCustomers.value)}
          changePct={kpis.totalCustomers.changePct}
          windowLabel={range.windowLabel}
        />
        <KpiCard
          icon={<Truck strokeWidth={1.75} />}
          label="Pending Delivery"
          value={String(kpis.pendingDelivery)}
        />
      </div>

      <div className="mt-[46px] grid grid-cols-1 gap-6 xl:grid-cols-2 min-[1380px]:gap-x-[72px]">
        <SalesOrdersChart data={data.monthly} />
        <RevenueTrendChart data={data.monthly} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2 min-[1380px]:gap-x-[72px]">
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

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2 min-[1380px]:gap-x-[72px]">
        <RecentOrders orders={data.recentOrders} total={data.recentOrdersTotal} />
        <TopProducts products={data.topProducts} />
      </div>
    </div>
  );
}
