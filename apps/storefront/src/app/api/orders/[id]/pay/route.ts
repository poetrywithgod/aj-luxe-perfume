import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma, withDbRetry } from "db";
import {
  PaystackError,
  initializeTransaction,
  toKobo,
  verifyTransaction,
} from "@/lib/paystack";
import { settleTransaction } from "@/lib/payments";

// Starts (or restarts) the Paystack payment for an order that is waiting on
// one, and hands back the hosted payment page to send the customer to.
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const order = await withDbRetry(() => prisma.order.findUnique({ where: { id } }));
  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }
  if (order.paymentMethod === "PAY_ON_DELIVERY") {
    return NextResponse.json({ error: "This order is paid on delivery." }, { status: 400 });
  }
  if (order.status !== "AWAITING_PAYMENT") {
    return NextResponse.json(
      { error: "This order isn't waiting for payment." },
      { status: 409 },
    );
  }

  try {
    // If an earlier attempt actually went through (customer paid, then came
    // back before we heard about it), don't charge them twice.
    if (order.paystackRef) {
      const earlier = await verifyTransaction(order.paystackRef).catch(() => null);
      if (earlier?.status === "success") {
        await settleTransaction(earlier);
        return NextResponse.json({ paid: true });
      }
    }

    // A fresh reference per attempt — Paystack won't reuse one.
    const reference = `${order.orderNumber}-${randomBytes(4).toString("hex")}`;
    const { authorizationUrl } = await initializeTransaction({
      email: order.email,
      amountKobo: toKobo(order.total.toNumber()),
      reference,
      callbackUrl: `${new URL(request.url).origin}/checkout/confirmation?order=${order.id}`,
      channels: order.paymentMethod === "CARD" ? ["card"] : ["bank_transfer"],
      orderId: order.id,
      orderNumber: order.orderNumber,
    });

    await withDbRetry(() =>
      prisma.order.updateMany({
        where: { id: order.id, status: "AWAITING_PAYMENT" },
        data: { paystackRef: reference },
      }),
    );

    return NextResponse.json({ authorizationUrl });
  } catch (error) {
    console.error(`[paystack] Couldn't start payment for order ${order.id}:`, error);
    const message =
      error instanceof PaystackError
        ? "We couldn't start the payment. Please try again in a moment."
        : "Something went wrong starting the payment.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
