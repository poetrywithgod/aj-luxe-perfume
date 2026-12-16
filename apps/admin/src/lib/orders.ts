import "server-only";
import { prisma, withDbRetry } from "db";
import type { OrderStatusValue } from "./dashboard-types";
import {
  ORDERS_PAGE_SIZE,
  allowedStatusChanges,
  type OrderDetail,
  type OrderRow,
  type OrderStats,
  type OrdersPageData,
  type PaymentMethodValue,
} from "./order-types";
import { escapeLike } from "./search";

const DAY_MS = 24 * 60 * 60 * 1000;

type NumberLike = { toNumber(): number } | number | string;
const toNumber = (v: NumberLike) =>
  typeof v === "number" ? v : typeof v === "string" ? Number(v) : v.toNumber();

export async function getOrderStats(nowMs: number = Date.now()): Promise<OrderStats> {
  const now = new Date(nowMs);
  const start = new Date(nowMs - 30 * DAY_MS);
  const prevStart = new Date(nowMs - 60 * DAY_MS);

  const [current, previous, shipped, pending] = await Promise.all([
    withDbRetry(() =>
      prisma.order.count({
        where: { createdAt: { gte: start, lte: now }, status: { notIn: ["CANCELLED", "AWAITING_PAYMENT"] } },
      }),
    ),
    withDbRetry(() =>
      prisma.order.count({
        where: { createdAt: { gte: prevStart, lt: start }, status: { notIn: ["CANCELLED", "AWAITING_PAYMENT"] } },
      }),
    ),
    withDbRetry(() =>
      prisma.order.count({
        where: { createdAt: { gte: start, lte: now }, status: { in: ["SHIPPED", "DELIVERED"] } },
      }),
    ),
    withDbRetry(() =>
      prisma.order.count({ where: { status: { in: ["PENDING", "PREPARING"] } } }),
    ),
  ]);

  return {
    totalOrders: current,
    totalOrdersChangePct: previous === 0 ? null : ((current - previous) / previous) * 100,
    totalShipped: shipped,
    pendingOrders: pending,
  };
}

/**
 * Every word typed must match the order number, email, or first/last name, so
 * "precious chioma", "#AJ-1042" and "gmail" all work.
 */
function searchWhere(query: string) {
  const tokens = query
    .split(/\s+/)
    .map((t) => t.replace(/^#/, ""))
    .filter(Boolean)
    .slice(0, 5)
    .map(escapeLike);
  if (tokens.length === 0) return {};
  return {
    AND: tokens.map((token) => ({
      OR: [
        { orderNumber: { contains: token, mode: "insensitive" as const } },
        { email: { contains: token, mode: "insensitive" as const } },
        { firstName: { contains: token, mode: "insensitive" as const } },
        { lastName: { contains: token, mode: "insensitive" as const } },
      ],
    })),
  };
}

export async function getOrdersPage(
  query: string,
  requestedPage: number,
): Promise<OrdersPageData> {
  const q = query.trim().slice(0, 100);
  const where = searchWhere(q);

  const total = await withDbRetry(() => prisma.order.count({ where }));
  const pageCount = Math.max(1, Math.ceil(total / ORDERS_PAGE_SIZE));
  const page = Math.min(Math.max(1, Math.floor(requestedPage) || 1), pageCount);

  const orders = await withDbRetry(() =>
    prisma.order.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip: (page - 1) * ORDERS_PAGE_SIZE,
      take: ORDERS_PAGE_SIZE,
      select: {
        id: true,
        orderNumber: true,
        firstName: true,
        lastName: true,
        email: true,
        total: true,
        status: true,
        createdAt: true,
      },
    }),
  );

  const counts = orders.length
    ? await withDbRetry(() =>
        prisma.orderItem.groupBy({
          by: ["orderId"],
          where: { orderId: { in: orders.map((o) => o.id) } },
          _sum: { quantity: true },
        }),
      )
    : [];
  const itemsByOrder = new Map(counts.map((c) => [c.orderId, c._sum.quantity ?? 0]));

  const rows: OrderRow[] = orders.map((o) => ({
    id: o.id,
    orderNumber: o.orderNumber,
    customerName: `${o.firstName} ${o.lastName}`.trim(),
    email: o.email,
    total: toNumber(o.total),
    createdAt: o.createdAt.toISOString(),
    itemCount: itemsByOrder.get(o.id) ?? 0,
    status: o.status as OrderStatusValue,
  }));

  return { rows, total, page, pageCount, query: q };
}

export async function getOrderDetail(id: string): Promise<OrderDetail | null> {
  const o = await withDbRetry(() =>
    prisma.order.findUnique({
      where: { id },
      include: {
        items: {
          orderBy: { id: "asc" },
          include: { product: { select: { name: true, images: true } } },
        },
      },
    }),
  );
  if (!o) return null;
  return {
    id: o.id,
    orderNumber: o.orderNumber,
    status: o.status as OrderStatusValue,
    paymentMethod: o.paymentMethod as PaymentMethodValue,
    createdAt: o.createdAt.toISOString(),
    firstName: o.firstName,
    lastName: o.lastName,
    email: o.email,
    phone: o.phone,
    address: o.address,
    city: o.city,
    state: o.state,
    customerNote: o.customerNote,
    subtotal: toNumber(o.subtotal),
    shippingFee: toNumber(o.shippingFee),
    discount: toNumber(o.discount),
    total: toNumber(o.total),
    items: o.items.map((i) => ({
      id: i.id,
      name: i.product.name,
      image: i.product.images[0] ?? null,
      quantity: i.quantity,
      priceEach: toNumber(i.priceEach),
    })),
  };
}

export type UpdateStatusResult =
  | { ok: true; status: OrderStatusValue; restocked: boolean }
  | { ok: false; reason: "not_found" | "not_allowed" | "changed" };

/**
 * Moves an order to a new status. Cancelling also returns every line item's
 * quantity to stock, in the same transaction, so stock can't drift. The
 * status write is guarded on the status we read, so two admins clicking at
 * once can't restock the same order twice.
 */
export async function updateOrderStatus(
  id: string,
  next: OrderStatusValue,
): Promise<UpdateStatusResult> {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id },
      select: { status: true, items: { select: { productId: true, quantity: true } } },
    });
    if (!order) return { ok: false, reason: "not_found" } as const;

    const current = order.status as OrderStatusValue;
    if (!allowedStatusChanges(current).includes(next)) {
      return { ok: false, reason: "not_allowed" } as const;
    }

    const moved = await tx.order.updateMany({
      where: { id, status: current },
      data: { status: next },
    });
    if (moved.count === 0) return { ok: false, reason: "changed" } as const;

    if (next === "CANCELLED") {
      for (const item of order.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        });
      }
    }
    return { ok: true, status: next, restocked: next === "CANCELLED" } as const;
  });
}
