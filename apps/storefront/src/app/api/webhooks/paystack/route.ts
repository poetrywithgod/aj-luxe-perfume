import { NextResponse } from "next/server";
import { isValidSignature, parseTransaction } from "@/lib/paystack";
import { settleTransaction } from "@/lib/payments";

// Paystack calls this when a payment succeeds, whether or not the customer
// came back to the site afterwards. It is the reliable path; the redirect
// back to /checkout/confirmation is just the fast one.
export async function POST(request: Request) {
  // The signature is over the exact bytes sent, so read the raw text first.
  const rawBody = await request.text();
  const signature = request.headers.get("x-paystack-signature");

  let valid = false;
  try {
    valid = Boolean(signature) && isValidSignature(rawBody, signature as string);
  } catch (error) {
    console.error("[paystack] Webhook can't be verified:", error);
    return NextResponse.json({ error: "Webhook not configured" }, { status: 500 });
  }
  if (!valid) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let event: { event?: unknown; data?: unknown };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  if (event.event === "charge.success") {
    const tx = parseTransaction(event.data);
    if (tx) {
      // Let a database failure surface as a 500 so Paystack retries later.
      const result = await settleTransaction(tx);
      console.log(`[paystack] charge.success ${tx.reference}: ${result}`);
    }
  }

  // Every other event (and anything we've already handled) is acknowledged.
  return NextResponse.json({ received: true });
}
