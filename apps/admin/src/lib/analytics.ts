import "server-only";
import { prisma, withDbRetry } from "db";
import type { AnalyticsData } from "./analytics-types";
import {
  LAGOS_OFFSET_MS,
  getRangeWindow,
  percentChange,
  toBreakdown,
  toNumber,
} from "./dashboard";
import { normalizeFamily, normalizeGender } from "./dashboard-categories";
import type { DashboardRange, Kpi, MonthlyPoint, TopProduct } from "./dashboard-types";

const TOP_PRODUCTS_LIMIT = 8;

const MONTH_LABEL = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" });

/** The year it currently is in the store's timezone (Africa/Lagos, UTC+1). */
function lagosYear(ms: number): number {
  return new Date(ms + LAGOS_OFFSET_MS).getUTCFullYear();
}

function kpi(current: number, previous: number): Kpi {
  return { value: current, changePct: percentChange(current, previous) };
}

function emptyYear(year: number): MonthlyPoint[] {
  return Array.from({ length: 12 }, (_, month) => {
    const label = MONTH_LABEL.format(new Date(Date.UTC(year, month, 1)));
    return { label, fullLabel: `${label} ${year}`, year, sales: 0, orders: 0, revenue: 0 };
  });
}

export async function getAnalyticsData(
  range: DashboardRange,
  requestedYear: number | null,
  nowMs: number = Date.now(),
): Promise<AnalyticsData> {
  const span = getRangeWindow(range, nowMs);
  const inWindow = { gte: span.start, lte: span.end };
  const inPrevWindow = { gte: span.prevStart, lte: span.prevEnd };

  const currentYear = lagosYear(nowMs);
  const firstOrder = await withDbRetry(() =>
    prisma.order.aggregate({ _min: { createdAt: true } }),
  );
  const firstYear = firstOrder._min.createdAt
    ? Math.min(lagosYear(firstOrder._min.createdAt.getTime()), currentYear)
    : currentYear;
  const years: number[] = [];
  for (let y = currentYear; y >= firstYear; y--) years.push(y);
  const year = requestedYear !== null && years.includes(requestedYear) ? requestedYear : currentYear;

  // Calendar-year bounds in store time.
  const yearStart = new Date(Date.UTC(year, 0, 1) - LAGOS_OFFSET_MS);
  const yearEnd = new Date(Date.UTC(year + 1, 0, 1) - LAGOS_OFFSET_MS);

  const [salesNow, salesBefore, revenueNow, revenueBefore, yearOrders, soldItems] =
    await Promise.all([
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
      withDbRetry(() =>
        prisma.order.aggregate({
          where: { createdAt: inWindow, status: "DELIVERED" },
          _sum: { total: true },
        }),
      ),
      withDbRetry(() =>
        prisma.order.aggregate({
          where: { createdAt: inPrevWindow, status: "DELIVERED" },
          _sum: { total: true },
        }),
      ),
      withDbRetry(() =>
        prisma.order.findMany({
          where: { createdAt: { gte: yearStart, lt: yearEnd }, status: { notIn: ["CANCELLED", "AWAITING_PAYMENT"] } },
          select: { createdAt: true, total: true, status: true },
        }),
      ),
      withDbRetry(() =>
        prisma.orderItem.findMany({
          where: { order: { createdAt: inWindow, status: { notIn: ["CANCELLED", "AWAITING_PAYMENT"] } } },
          select: {
            quantity: true,
            priceEach: true,
            product: { select: { id: true, name: true, gender: true, scentProfile: true } },
          },
        }),
      ),
    ]);

  // --- Month by month for the chosen year --------------------------------
  const monthly = emptyYear(year);
  for (const order of yearOrders) {
    const month = new Date(order.createdAt.getTime() + LAGOS_OFFSET_MS).getUTCMonth();
    const bucket = monthly[month];
    const total = toNumber(order.total);
    bucket.sales += total;
    bucket.orders += 1;
    if (order.status === "DELIVERED") bucket.revenue += total;
  }

  // --- Units by gender / fragrance family, and best sellers --------------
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

  const sales = toNumber(salesNow._sum.total);
  const salesPrev = toNumber(salesBefore._sum.total);
  const orders = salesNow._count._all;
  const ordersPrev = salesBefore._count._all;
  const avgNow = orders > 0 ? sales / orders : 0;
  const avgPrev = ordersPrev > 0 ? salesPrev / ordersPrev : 0;

  return {
    range,
    year,
    currentYear,
    years,
    kpis: {
      revenue: kpi(toNumber(revenueNow._sum.total), toNumber(revenueBefore._sum.total)),
      avgOrderValue: kpi(avgNow, avgPrev),
      growthPct: percentChange(sales, salesPrev),
    },
    monthly,
    genderBreakdown: toBreakdown(genderTotals),
    familyBreakdown: toBreakdown(familyTotals),
    topProducts,
  };
}
