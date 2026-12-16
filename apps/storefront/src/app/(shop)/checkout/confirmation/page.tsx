import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma, withDbRetry } from "db";
import { OrderConfirmation, type ConfirmedOrder } from "@/components/checkout/OrderConfirmation";
import { PaymentPending } from "@/components/checkout/PaymentPending";
import { PAYMENT_HOLD_MINUTES, settleTransaction } from "@/lib/payments";
import { verifyTransaction } from "@/lib/paystack";

export const metadata: Metadata = {
  title: "Order Confirmed",
  robots: { index: false },
};

export default async function OrderConfirmationPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  const { order: orderId } = await searchParams;

  // The payment step now creates a real Order via /api/orders and links
  // here with ?order=<id> — if that id is missing or doesn't resolve
  // (direct nav, stale/shared link), there's no real order to show.
  if (!orderId) {
    notFound();
  }

  const loadOrder = () =>
    withDbRetry(() =>
      prisma.order.findUnique({
        where: { id: orderId },
        include: { items: { include: { product: true } } },
      }),
    );

  let order = await loadOrder();

  if (!order) {
    notFound();
  }

  // Back from Paystack (or just reloading while a payment is outstanding):
  // ask Paystack directly rather than waiting for its webhook, so a paid
  // order shows as confirmed straight away. If Paystack can't be reached,
  // fall through — the webhook will still settle it.
  if (order.status === "AWAITING_PAYMENT" && order.paystackRef) {
    try {
      const tx = await verifyTransaction(order.paystackRef);
      if (tx.status === "success") {
        await settleTransaction(tx);
        order = (await loadOrder()) ?? order;
      }
    } catch (error) {
      console.warn(`[confirmation] Couldn't check payment for order ${order.id}:`, error);
    }
  }

  const confirmedOrder: ConfirmedOrder = {
    orderNumber: order.orderNumber,
    status: order.status,
    total: order.total.toNumber(),
    createdAt: order.createdAt.toISOString(),
    items: order.items.map((item) => ({
      productId: item.productId,
      name: item.product.name,
      image: item.product.images[0],
      volumeMl: item.product.volumeMl,
      qty: item.quantity,
      priceEach: item.priceEach.toNumber(),
    })),
  };

  if (order.status === "AWAITING_PAYMENT") {
    return (
      <PaymentPending
        orderId={order.id}
        orderNumber={confirmedOrder.orderNumber}
        total={confirmedOrder.total}
        items={confirmedOrder.items}
        holdMinutes={PAYMENT_HOLD_MINUTES}
      />
    );
  }

  // No order-based recommendation logic exists yet — best sellers are a
  // reasonable stand-in, same as before.
  const products = await withDbRetry(() =>
    prisma.product.findMany({
      where: { isBestSeller: true },
      take: 3,
      orderBy: { createdAt: "desc" },
    }),
  );

  const recommended = products.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    price: p.price.toNumber(),
    image: p.images[0],
  }));

  return <OrderConfirmation order={confirmedOrder} recommended={recommended} />;
}
