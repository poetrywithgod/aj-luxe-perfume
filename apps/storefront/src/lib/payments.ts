import "server-only";
import { prisma, withDbRetry } from "db";
import { toKobo, verifyTransaction, type PaystackTransaction } from "@/lib/paystack";

/** How long an unpaid card / bank-transfer order keeps its stock reserved. */
export const PAYMENT_HOLD_MINUTES = 60;

export type SettleResult =
  | "paid" // this call moved the order to PENDING
  | "already-paid" // nothing to do — webhook / callback got there first
  | "revived" // order had expired, but the stock was still there
  | "needs-refund" // customer paid after expiry and the stock is gone
  | "not-successful"
  | "amount-mismatch"
  | "unknown-order";

class OutOfStock extends Error {}

type OrderForSettle = {
  id: string;
  status: string;
  paidAt: Date | null;
  items: { productId: string; quantity: number }[];
};

async function afterNotAwaiting(
  order: OrderForSettle,
  tx: PaystackTransaction,
): Promise<SettleResult> {
  if (order.status !== "CANCELLED" || order.paidAt) return "already-paid";

  // The hold expired (or an admin cancelled it) and then the customer paid
  // anyway. Take the stock back if it's still there and honour the order.
  try {
    await withDbRetry(() =>
      prisma.$transaction(async (db) => {
        for (const item of order.items) {
          const result = await db.product.updateMany({
            where: { id: item.productId, stock: { gte: item.quantity } },
            data: { stock: { decrement: item.quantity } },
          });
          if (result.count === 0) throw new OutOfStock();
        }
        const revived = await db.order.updateMany({
          where: { id: order.id, status: "CANCELLED", paidAt: null },
          data: { status: "PENDING", paidAt: new Date(), paystackRef: tx.reference },
        });
        if (revived.count === 0) throw new OutOfStock(); // someone else settled it; roll back our decrement
      }),
    );
    return "revived";
  } catch (error) {
    if (!(error instanceof OutOfStock)) throw error;
  }

  // Record that money was received so the order isn't silently lost.
  await withDbRetry(() =>
    prisma.order.updateMany({
      where: { id: order.id, paidAt: null },
      data: { paidAt: new Date(), paystackRef: tx.reference },
    }),
  );
  console.error(
    `[paystack] Order ${order.id} was paid (ref ${tx.reference}) after it had been cancelled, ` +
      `and its stock is no longer available. Refund it from the Paystack dashboard.`,
  );
  return "needs-refund";
}

/**
 * Turns a *successful* Paystack transaction into a paid order. Safe to call
 * any number of times, from the redirect back, the webhook, or both at once:
 * the status change is a guarded update, so only one call wins.
 */
export async function settleTransaction(tx: PaystackTransaction): Promise<SettleResult> {
  if (tx.status !== "success") return "not-successful";

  const order = await withDbRetry(() =>
    prisma.order.findFirst({
      where: tx.orderId ? { id: tx.orderId } : { paystackRef: tx.reference },
      select: {
        id: true,
        status: true,
        paidAt: true,
        total: true,
        paymentMethod: true,
        items: { select: { productId: true, quantity: true } },
      },
    }),
  );
  if (!order || order.paymentMethod === "PAY_ON_DELIVERY") return "unknown-order";

  // Never trust that "success" means "success for this order's amount".
  if (tx.currency !== "NGN" || tx.amount !== toKobo(order.total.toNumber())) {
    console.error(
      `[paystack] Amount mismatch on order ${order.id}: expected ${toKobo(order.total.toNumber())} NGN kobo, ` +
        `got ${tx.amount} ${tx.currency} (ref ${tx.reference}). Not marking it paid.`,
    );
    return "amount-mismatch";
  }

  if (order.status === "AWAITING_PAYMENT") {
    const result = await withDbRetry(() =>
      prisma.order.updateMany({
        where: { id: order.id, status: "AWAITING_PAYMENT" },
        data: { status: "PENDING", paidAt: new Date(), paystackRef: tx.reference },
      }),
    );
    if (result.count === 1) return "paid";

    // Lost a race — look again at where the order ended up.
    const fresh = await withDbRetry(() =>
      prisma.order.findUnique({ where: { id: order.id }, select: { status: true, paidAt: true } }),
    );
    if (!fresh) return "unknown-order";
    return afterNotAwaiting({ ...order, ...fresh }, tx);
  }

  return afterNotAwaiting(order, tx);
}

/**
 * Cancels card / bank-transfer orders nobody paid for within the hold window
 * and puts their stock back. Run whenever a new order comes in, so reserved
 * stock never stays locked up for long without needing a scheduled job.
 */
export async function expireUnpaidOrders(now: Date = new Date()): Promise<number> {
  const cutoff = new Date(now.getTime() - PAYMENT_HOLD_MINUTES * 60_000);
  const stale = await withDbRetry(() =>
    prisma.order.findMany({
      where: { status: "AWAITING_PAYMENT", createdAt: { lt: cutoff } },
      select: { id: true, paystackRef: true },
      take: 25,
    }),
  );

  let expired = 0;
  for (const candidate of stale) {
    try {
      // A payment might be on its way (a slow bank transfer, a webhook that
      // hasn't landed yet) — ask Paystack before giving the stock away. If
      // Paystack can't be reached, leave it for the next sweep.
      if (candidate.paystackRef) {
        const tx = await verifyTransaction(candidate.paystackRef);
        if (tx.status === "success") {
          await settleTransaction(tx);
          continue;
        }
      }

      const cancelled = await withDbRetry(() =>
        prisma.$transaction(async (db) => {
          const result = await db.order.updateMany({
            where: { id: candidate.id, status: "AWAITING_PAYMENT" },
            data: { status: "CANCELLED" },
          });
          if (result.count === 0) return false;
          const items = await db.orderItem.findMany({
            where: { orderId: candidate.id },
            select: { productId: true, quantity: true },
          });
          for (const item of items) {
            await db.product.update({
              where: { id: item.productId },
              data: { stock: { increment: item.quantity } },
            });
          }
          return true;
        }),
      );
      if (cancelled) expired++;
    } catch (error) {
      console.warn(`[payments] Couldn't expire order ${candidate.id}:`, error);
    }
  }
  return expired;
}
