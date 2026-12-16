// Shared (server + client) types for the admin dashboard. Kept free of any
// server-only imports so chart/table components can import them directly.

export type DashboardRange = "today" | "week" | "month";

export const DASHBOARD_RANGES: ReadonlyArray<{
  value: DashboardRange;
  label: string;
  /** Shown in brackets beside each KPI's change, e.g. "(30 days)". */
  windowLabel: string;
  /** Used in the pie-chart title, e.g. "Total Sales This Month". */
  titleSuffix: string;
}> = [
  { value: "today", label: "Today", windowLabel: "today", titleSuffix: "Today" },
  { value: "week", label: "This Week", windowLabel: "7 days", titleSuffix: "This Week" },
  { value: "month", label: "This Month", windowLabel: "30 days", titleSuffix: "This Month" },
];

export const DEFAULT_RANGE: DashboardRange = "month";

export function parseRange(value: string | string[] | undefined): DashboardRange {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw === "today" || raw === "week" || raw === "month" ? raw : DEFAULT_RANGE;
}

export type OrderStatusValue =
  | "PENDING"
  | "PREPARING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED"
  | "AWAITING_PAYMENT";

export type Kpi = {
  value: number;
  /** % change vs. the previous equal-length window; null when there is no prior data to compare to. */
  changePct: number | null;
};

export type MonthlyPoint = {
  /** "Jan" */
  label: string;
  /** "Jan 2026" */
  fullLabel: string;
  year: number;
  /** Order value booked in the month (all non-cancelled orders), NGN. */
  sales: number;
  /** Number of non-cancelled orders placed in the month. */
  orders: number;
  /** Value of orders that reached DELIVERED, NGN. */
  revenue: number;
};

export type BreakdownSlice = {
  key: string;
  /** Units sold. */
  value: number;
};

export type RecentOrder = {
  id: string;
  orderNumber: string;
  customerName: string;
  total: number;
  status: OrderStatusValue;
};

export type TopProduct = {
  id: string;
  name: string;
  units: number;
  revenue: number;
};

export type DashboardData = {
  range: DashboardRange;
  kpis: {
    totalSales: Kpi;
    totalOrders: Kpi;
    totalCustomers: Kpi;
    pendingDelivery: number;
  };
  monthly: MonthlyPoint[];
  genderBreakdown: BreakdownSlice[];
  familyBreakdown: BreakdownSlice[];
  recentOrders: RecentOrder[];
  /** Orders placed in the selected range (incl. cancelled), for "Showing 4 of N". */
  recentOrdersTotal: number;
  topProducts: TopProduct[];
};

export type NotificationCounts = {
  pendingReviews: number;
  pendingOrders: number;
};
