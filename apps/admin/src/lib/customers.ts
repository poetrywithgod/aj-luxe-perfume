import "server-only";
import { prisma, withDbRetry } from "db";
import {
  CUSTOMERS_PAGE_SIZE,
  type CustomerProfile,
  type CustomerRow,
  type CustomerStats,
  type CustomersPageData,
  type CustomerStatusValue,
  type SettableCustomerStatus,
} from "./customer-types";
import { escapeLike } from "./search";

const DAY_MS = 24 * 60 * 60 * 1000;
/** A customer with no order for this long (and an account older than this) shows as Inactive. */
const INACTIVE_AFTER_DAYS = 90;

type NumberLike = { toNumber(): number } | number | string | null | undefined;
const toNumber = (v: NumberLike) =>
  v == null ? 0 : typeof v === "number" ? v : typeof v === "string" ? Number(v) : v.toNumber();

type OrderSummary = { count: number; spent: number; lastOrderAt: Date | null };

/** Order count, spend and most recent order for the given customers (cancelled orders ignored). */
async function summariseOrders(customerIds: string[]): Promise<Map<string, OrderSummary>> {
  if (customerIds.length === 0) return new Map();
  const groups = await withDbRetry(() =>
    prisma.order.groupBy({
      by: ["customerId"],
      where: { customerId: { in: customerIds }, status: { notIn: ["CANCELLED", "AWAITING_PAYMENT"] } },
      _count: { _all: true },
      _sum: { total: true },
      _max: { createdAt: true },
    }),
  );
  const map = new Map<string, OrderSummary>();
  for (const g of groups) {
    if (!g.customerId) continue;
    map.set(g.customerId, {
      count: g._count._all,
      spent: toNumber(g._sum.total),
      lastOrderAt: g._max.createdAt,
    });
  }
  return map;
}

/**
 * VIP and Blocked are set by an admin and always win. Otherwise a customer is
 * Active, unless their account is older than 90 days and they haven't ordered
 * in that long (or ever), in which case they show as Inactive.
 */
function effectiveStatus(
  stored: CustomerStatusValue,
  createdAt: Date,
  lastOrderAt: Date | null,
  nowMs: number,
): CustomerStatusValue {
  if (stored === "VIP" || stored === "BLOCKED") return stored;
  const cutoff = nowMs - INACTIVE_AFTER_DAYS * DAY_MS;
  const lastActivity = Math.max(createdAt.getTime(), lastOrderAt?.getTime() ?? 0);
  return lastActivity < cutoff ? "INACTIVE" : "ACTIVE";
}

export async function getCustomerStats(nowMs: number = Date.now()): Promise<CustomerStats> {
  const start = new Date(nowMs - 30 * DAY_MS);
  const prevStart = new Date(nowMs - 60 * DAY_MS);

  const [total, vip, recent, previous] = await Promise.all([
    withDbRetry(() => prisma.customer.count()),
    withDbRetry(() => prisma.customer.count({ where: { status: "VIP" } })),
    withDbRetry(() => prisma.customer.count({ where: { createdAt: { gte: start } } })),
    withDbRetry(() =>
      prisma.customer.count({ where: { createdAt: { gte: prevStart, lt: start } } }),
    ),
  ]);

  return {
    totalCustomers: total,
    signupChangePct: previous === 0 ? null : ((recent - previous) / previous) * 100,
    vipCustomers: vip,
    newCustomers: recent,
  };
}

/**
 * Every word typed must match the customer's name, email, phone or customer
 * number, so "precious chioma", "gmail", "CU-007" and "0803" all work.
 */
function searchWhere(query: string) {
  const tokens = query
    .split(/\s+/)
    .map((t) => t.replace(/^#/, ""))
    .filter(Boolean)
    .slice(0, 5);
  if (tokens.length === 0) return {};
  return {
    AND: tokens.map((raw) => {
      const token = escapeLike(raw);
      const numberMatch = /^(?:cu-?)?(\d{1,9})$/i.exec(raw);
      return {
        OR: [
          { email: { contains: token, mode: "insensitive" as const } },
          { firstName: { contains: token, mode: "insensitive" as const } },
          { lastName: { contains: token, mode: "insensitive" as const } },
          { phone: { contains: token, mode: "insensitive" as const } },
          ...(numberMatch ? [{ customerNumber: Number(numberMatch[1]) }] : []),
        ],
      };
    }),
  };
}

export async function getCustomersPage(
  query: string,
  requestedPage: number,
  nowMs: number = Date.now(),
): Promise<CustomersPageData> {
  const q = query.trim().slice(0, 100);
  const where = searchWhere(q);

  const total = await withDbRetry(() => prisma.customer.count({ where }));
  const pageCount = Math.max(1, Math.ceil(total / CUSTOMERS_PAGE_SIZE));
  const page = Math.min(Math.max(1, Math.floor(requestedPage) || 1), pageCount);

  const customers = await withDbRetry(() =>
    prisma.customer.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip: (page - 1) * CUSTOMERS_PAGE_SIZE,
      take: CUSTOMERS_PAGE_SIZE,
      select: {
        id: true,
        customerNumber: true,
        firstName: true,
        lastName: true,
        email: true,
        status: true,
        createdAt: true,
      },
    }),
  );

  const summaries = await summariseOrders(customers.map((c) => c.id));

  const rows: CustomerRow[] = customers.map((c) => {
    const s = summaries.get(c.id);
    return {
      id: c.id,
      customerNumber: c.customerNumber,
      name: `${c.firstName} ${c.lastName}`.trim(),
      email: c.email,
      avgOrderValue: s && s.count > 0 ? s.spent / s.count : 0,
      joinedAt: c.createdAt.toISOString(),
      totalSpent: s?.spent ?? 0,
      status: effectiveStatus(c.status, c.createdAt, s?.lastOrderAt ?? null, nowMs),
    };
  });

  return { rows, total, page, pageCount, query: q };
}

export async function getCustomerProfile(
  id: string,
  nowMs: number = Date.now(),
): Promise<CustomerProfile | null> {
  const c = await withDbRetry(() =>
    prisma.customer.findUnique({
      where: { id },
      select: {
        id: true,
        customerNumber: true,
        firstName: true,
        lastName: true,
        email: true,
        status: true,
        createdAt: true,
      },
    }),
  );
  if (!c) return null;

  const s = (await summariseOrders([c.id])).get(c.id);
  const count = s?.count ?? 0;
  const spent = s?.spent ?? 0;
  return {
    id: c.id,
    customerNumber: c.customerNumber,
    name: `${c.firstName} ${c.lastName}`.trim(),
    email: c.email,
    joinedAt: c.createdAt.toISOString(),
    status: effectiveStatus(c.status, c.createdAt, s?.lastOrderAt ?? null, nowMs),
    orderCount: count,
    totalSpent: spent,
    avgOrderValue: count > 0 ? spent / count : 0,
  };
}

/** Returns false when the customer doesn't exist. */
export async function setCustomerStatus(
  id: string,
  status: SettableCustomerStatus,
): Promise<boolean> {
  const result = await withDbRetry(() =>
    prisma.customer.updateMany({ where: { id }, data: { status } }),
  );
  return result.count > 0;
}

/** The customer's one ongoing conversation, created empty if they don't have one yet. */
export async function findOrCreateConversation(customerId: string): Promise<string | null> {
  const customer = await withDbRetry(() =>
    prisma.customer.findUnique({ where: { id: customerId }, select: { id: true } }),
  );
  if (!customer) return null;

  const existing = await withDbRetry(() =>
    prisma.conversation.findFirst({
      where: { customerId },
      orderBy: { createdAt: "asc" },
      select: { id: true },
    }),
  );
  if (existing) return existing.id;

  const created = await withDbRetry(() =>
    prisma.conversation.create({ data: { customerId }, select: { id: true } }),
  );
  return created.id;
}
