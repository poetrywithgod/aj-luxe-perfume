import "server-only";
import { prisma, withDbRetry } from "db";
import {
  normalizeFamily,
  normalizeGender,
} from "./dashboard-categories";
import type {
  BreakdownSlice,
  DashboardData,
  DashboardRange,
  Kpi,
  MonthlyPoint,
  NotificationCounts,
  OrderStatusValue,
  RecentOrder,
  TopProduct,
} from "./dashboard-types";

// Africa/Lagos is UTC+1 all year (no daylight saving), so a fixed offset is
// enough to bucket orders into the store's local days and months.
export const LAGOS_OFFSET_MS = 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const TREND_MONTHS = 6;
const RECENT_ORDERS_LIMIT = 4;
const TOP_PRODUCTS_LIMIT = 5;

type NumberLike = { toNumber(): number } | number | string | null | undefined;

export function toNumber(value: NumberLike): number {
  if (value == null) return 0;
  if (typeof value === "number") return value;
  if (typeof value === "string") return Number(value);
  return value.toNumber();
}

function startOfLagosDay(nowMs: number): number {
  const shifted = new Date(nowMs + LAGOS_OFFSET_MS);
  return (
    Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate()) -
    LAGOS_OFFSET_MS
  );
}

type RangeWindow = {
  start: Date;
  end: Date;
  prevStart: Date;
  prevEnd: Date;
};

/**
 * "Today" is the store's local day so far, compared with the same stretch of
 * yesterday. "This Week" / "This Month" are rolling 7 / 30 day windows,
 * compared with the equally long window just before them — matching the
 * "(30 days)" wording in the design.
 */
export function getRangeWindow(range: DashboardRange, nowMs: number): RangeWindow {
  let startMs: number;
  let shiftMs: number;

  if (range === "today") {
    startMs = startOfLagosDay(nowMs);
    shiftMs = DAY_MS;
  } else {
    const days = range === "week" ? 7 : 30;
    startMs = nowMs - days * DAY_MS;
    shiftMs = days * DAY_MS;
  }

  return {
    start: new Date(startMs),
    end: new Date(nowMs),
    prevStart: new Date(startMs - shiftMs),
    prevEnd: new Date(nowMs - shiftMs),
  };
}

export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return ((current - previous) / previous) * 100;
}

function kpi(current: number, previous: number): Kpi {
  return { value: current, changePct: percentChange(current, previous) };
}

const MONTH_LABEL = new Intl.DateTimeFormat("en-US", {
  month: "short",
  timeZone: "UTC",
});

function buildMonthBuckets(nowMs: number): {
  buckets: MonthlyPoint[];
  startMs: number;
  firstYear: number;
  firstMonth: number;
} {
  const shiftedNow = new Date(nowMs + LAGOS_OFFSET_MS);
  const year = shiftedNow.getUTCFullYear();
  const month = shiftedNow.getUTCMonth();

  const buckets: MonthlyPoint[] = Array.from({ length: TREND_MONTHS }, (_, i) => {
    const date = new Date(Date.UTC(year, month - (TREND_MONTHS - 1 - i), 1));
    const label = MONTH_LABEL.format(date);
    return {
      label,
      fullLabel: `${label} ${date.getUTCFullYear()}`,
      year: date.getUTCFullYear(),
      sales: 0,
      orders: 0,
      revenue: 0,
    };
  });

  const first = new Date(Date.UTC(year, month - (TREND_MONTHS - 1), 1));
  return {
    buckets,
    startMs: first.getTime() - LAGOS_OFFSET_MS,
    firstYear: first.getUTCFullYear(),
    firstMonth: first.getUTCMonth(),
  };
}

export function toBreakdown(totals: Map<string, number>): BreakdownSlice[] {
  return [...totals.entries()]
    .filter(([, value]) => value > 0)
    .map(([key, value]) => ({ key, value }))
    .sort((a, b) => b.value - a.value);
}

export async function getDashboardData(
  range: DashboardRange,
  nowMs: number = Date.now(),
): Promise<DashboardData> {
  const span = getRangeWindow(range, nowMs);
  const inWindow = { gte: span.start, lte: span.end };
  const inPrevWindow = { gte: span.prevStart, lte: span.prevEnd };
  const months = buildMonthBuckets(nowMs);

  const [
    currentSales,
    previousSales,
    customersTotal,
    customersBeforeWindow,
    pendingDelivery,
    monthlyOrders,
    soldItems,
    recentOrders,
    recentOrdersTotal,
  ] = await Promise.all([
    withDbRetry(() =>
      prisma.order.aggregate({
        where: { createdAt: inWindow, status: { notIn: ["CANCELLED", "AWAITING_PAYMENT"] } },
        _sum: { total: true },
        _count: { _all: true },
      }),
    ),
    withDbRetry(() =>
      prisma.order.aggregate({
        where: { createdAt: inPrevWindow, status: { notIn: ["CANCELLED", "AWAITING_PAYMENT"] } },
        _sum: { total: true },
        _count: { _all: true },
      }),
    ),
    withDbRetry(() => prisma.customer.count()),
    withDbRetry(() =>
      prisma.customer.count({ where: { createdAt: { lt: span.start } } }),
    ),
    withDbRetry(() =>
      prisma.order.count({
        where: { status: { in: ["PENDING", "PREPARING", "SHIPPED"] } },
      }),
    ),
    withDbRetry(() =>
      prisma.order.findMany({
        where: {
          createdAt: { gte: new Date(months.startMs) },
          status: { notIn: ["CANCELLED", "AWAITING_PAYMENT"] },
        },
        select: { createdAt: true, total: true, status: true },
      }),
    ),
    withDbRetry(() =>
      prisma.orderItem.findMany({
        where: {
          order: { createdAt: inWindow, status: { notIn: ["CANCELLED", "AWAITING_PAYMENT"] } },
        },
        select: {
          quantity: true,
          priceEach: true,
          product: {
            select: { id: true, name: true, gender: true, scentProfile: true },
          },
        },
      }),
    ),
    withDbRetry(() =>
      prisma.order.findMany({
        where: { createdAt: inWindow },
        orderBy: { createdAt: "desc" },
        take: RECENT_ORDERS_LIMIT,
        select: {
          id: true,
          orderNumber: true,
          firstName: true,
          lastName: true,
          total: true,
          status: true,
        },
      }),
    ),
    withDbRetry(() => prisma.order.count({ where: { createdAt: inWindow } })),
  ]);

  // --- Monthly trend (Sales & Orders + Revenue Trend charts) -------------
  for (const order of monthlyOrders) {
    const local = new Date(order.createdAt.getTime() + LAGOS_OFFSET_MS);
    const index =
      (local.getUTCFullYear() - months.firstYear) * 12 +
      (local.getUTCMonth() - months.firstMonth);
    const bucket = months.buckets[index];
    if (!bucket) continue;
    const total = toNumber(order.total);
    bucket.sales += total;
    bucket.orders += 1;
    if (order.status === "DELIVERED") bucket.revenue += total;
  }

  // --- Units sold per gender / fragrance family, and top products --------
  const genderTotals = new Map<string, number>();
  const familyTotals = new Map<string, number>();
  const productTotals = new Map<string, TopProduct>();

  for (const item of soldItems) {
    const gender = normalizeGender(item.product.gender);
    const family = normalizeFamily(item.product.scentProfile);
    genderTotals.set(gender, (genderTotals.get(gender) ?? 0) + item.quantity);
    familyTotals.set(family, (familyTotals.get(family) ?? 0) + item.quantity);

    const existing = productTotals.get(item.product.id) ?? {
      id: item.product.id,
      name: item.product.name,
      units: 0,
      revenue: 0,
    };
    existing.units += item.quantity;
    existing.revenue += item.quantity * toNumber(item.priceEach);
    productTotals.set(item.product.id, existing);
  }

  const topProducts = [...productTotals.values()]
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, TOP_PRODUCTS_LIMIT);

  const recent: RecentOrder[] = recentOrders.map((order) => ({
    id: order.id,
    orderNumber: order.orderNumber,
    customerName: `${order.firstName} ${order.lastName}`.trim(),
    total: toNumber(order.total),
    status: order.status as OrderStatusValue,
  }));

  const salesNow = toNumber(currentSales._sum.total);
  const salesBefore = toNumber(previousSales._sum.total);

  return {
    range,
    kpis: {
      totalSales: kpi(salesNow, salesBefore),
      totalOrders: kpi(currentSales._count._all, previousSales._count._all),
      // Customers are cumulative: the card shows everyone registered, and the
      // change is how much that grew over the window.
      totalCustomers: {
        value: customersTotal,
        changePct: percentChange(customersTotal, customersBeforeWindow),
      },
      pendingDelivery,
    },
    monthly: months.buckets,
    genderBreakdown: toBreakdown(genderTotals),
    familyBreakdown: toBreakdown(familyTotals),
    recentOrders: recent,
    recentOrdersTotal,
    topProducts,
  };
}

// Dashboard-wide counts for the top bar's notification bell.
export async function getNotificationCounts(): Promise<NotificationCounts> {
  const [pendingReviews, pendingOrders] = await Promise.all([
    withDbRetry(() => prisma.review.count({ where: { status: "PENDING" } })),
    withDbRetry(() => prisma.order.count({ where: { status: "PENDING" } })),
  ]);
  return { pendingReviews, pendingOrders };
}
