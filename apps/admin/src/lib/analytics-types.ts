// Shared (server + client) types and URL helpers for the admin Analytics page.
import type {
  BreakdownSlice,
  DashboardRange,
  Kpi,
  MonthlyPoint,
  TopProduct,
} from "./dashboard-types";

export type AnalyticsData = {
  /** Period for the KPI cards, pies and top products. */
  range: DashboardRange;
  /** Calendar year shown by the two trend charts. */
  year: number;
  /** The store's current year, which is the default when the URL names none. */
  currentYear: number;
  /** Years that can be picked, newest first (first order's year up to this year). */
  years: number[];
  kpis: {
    /** Value of delivered orders in the period. */
    revenue: Kpi;
    /** Average value of non-cancelled orders in the period. */
    avgOrderValue: Kpi;
    /** How much sales grew vs the previous equal period, as a percentage (null: nothing to compare). */
    growthPct: number | null;
  };
  /** Twelve entries, January to December of `year`. */
  monthly: MonthlyPoint[];
  genderBreakdown: BreakdownSlice[];
  familyBreakdown: BreakdownSlice[];
  topProducts: TopProduct[];
};

export function parseYear(value: string | string[] | undefined): number | null {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw || !/^\d{4}$/.test(raw)) return null;
  return Number(raw);
}

/** /analytics URL for a period and year; defaults are left out to keep links short. */
export function analyticsHref(opts: {
  range: DashboardRange;
  year: number;
  currentYear: number;
}): string {
  const params = new URLSearchParams();
  if (opts.range !== "month") params.set("range", opts.range);
  if (opts.year !== opts.currentYear) params.set("year", String(opts.year));
  const qs = params.toString();
  return qs ? `/analytics?${qs}` : "/analytics";
}
