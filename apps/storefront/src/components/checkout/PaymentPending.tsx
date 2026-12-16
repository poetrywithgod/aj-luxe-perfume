"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Clock, Lock, RefreshCw } from "lucide-react";
import { formatNaira } from "@/lib/format";
import type { ConfirmedOrderItem } from "@/components/checkout/OrderConfirmation";

// How often to re-check while the page is open — a bank transfer can land
// a minute or two after the customer is sent back here.
const RECHECK_MS = 10_000;

export function PaymentPending({
  orderId,
  orderNumber,
  total,
  items,
  holdMinutes,
}: {
  orderId: string;
  orderNumber: string;
  total: number;
  items: ConfirmedOrderItem[];
  holdMinutes: number;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, RECHECK_MS);
    return () => clearInterval(id);
  }, [router]);

  async function pay() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/orders/${orderId}/pay`, { method: "POST" });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.paid) {
        router.refresh();
        return;
      }
      if (res.ok && typeof data?.authorizationUrl === "string") {
        window.location.assign(data.authorizationUrl);
        return;
      }
      setError(data?.error ?? "We couldn't start the payment. Please try again.");
    } catch {
      setError("Couldn't reach the server. Please try again.");
    }
    setBusy(false);
  }

  return (
    <div className="mx-auto max-w-2xl px-4 sm:px-6 py-16">
      <div className="flex justify-center mb-8">
        <span className="w-20 h-20 rounded-full bg-gold/20 flex items-center justify-center">
          <Clock size={36} className="text-aubergine" />
        </span>
      </div>

      <h1 className="font-display text-4xl text-aubergine text-center mb-4">
        Complete Your Payment
      </h1>
      <p className="text-base text-charcoal-soft text-center mb-10">
        We haven&apos;t received your payment for order{" "}
        <span className="font-medium text-aubergine">#{orderNumber}</span> yet. Your items are
        reserved for {holdMinutes} minutes from when you ordered. If you&apos;ve already paid,
        this page updates by itself within a minute or two.
      </p>

      <div className="bg-white rounded-2xl border border-aubergine/10 shadow-sm p-6 sm:p-8 mb-6">
        <ul className="space-y-3 mb-5">
          {items.map((item) => (
            <li key={item.productId} className="flex items-center justify-between text-sm">
              <span className="text-charcoal">
                {item.name} × {item.qty}
              </span>
              <span className="text-aubergine font-medium">
                {formatNaira(item.priceEach * item.qty)}
              </span>
            </li>
          ))}
        </ul>
        <div className="flex items-center justify-between border-t border-aubergine/10 pt-4">
          <span className="font-display text-lg text-aubergine">Total (incl. shipping)</span>
          <span className="font-display text-xl text-aubergine">{formatNaira(total)}</span>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="text-sm text-red-500 bg-red-50 border border-red-200 rounded-lg px-4 py-3 mb-4"
        >
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={pay}
        disabled={busy}
        className="w-full rounded-lg bg-aubergine text-cream text-base font-medium py-4 hover:bg-aubergine-light transition-colors disabled:opacity-60"
      >
        {busy ? "Opening Paystack..." : `Pay ${formatNaira(total)} now`}
      </button>

      <div className="flex items-center justify-between mt-4 text-sm">
        <button
          type="button"
          onClick={() => router.refresh()}
          className="inline-flex items-center gap-1.5 text-charcoal-soft hover:text-aubergine transition-colors"
        >
          <RefreshCw size={14} /> Check payment status
        </button>
        <Link href="/contact" className="text-charcoal-soft hover:text-aubergine transition-colors">
          Need help?
        </Link>
      </div>

      <p className="flex items-center justify-center gap-2 mt-8 text-xs text-charcoal-soft">
        <Lock size={14} className="text-gold" />
        Payments are processed securely by Paystack
      </p>
    </div>
  );
}
