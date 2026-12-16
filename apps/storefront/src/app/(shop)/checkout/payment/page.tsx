"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  CreditCard,
  Building2,
  Truck,
  Zap,
  ShieldCheck,
  Clock,
  ArrowRight,
  ChevronDown,
  Lock,
} from "lucide-react";
import { useCart } from "@/lib/cart-context";
import { useCheckout } from "@/lib/checkout-context";
import { formatNaira } from "@/lib/format";
import { CheckoutStepper } from "@/components/checkout/CheckoutStepper";

type Method = "card" | "bank-transfer";

// Matches PAYMENT_HOLD_MINUTES in lib/payments.ts (server-only, so not imported).
const HOLD_MINUTES = 60;

export default function PaymentMethodPage() {
  const router = useRouter();
  const { items, subtotal, clear: clearCart } = useCart();
  const { shipping, hydrated, clearShipping } = useCheckout();
  const [method, setMethod] = useState<Method>("bank-transfer");
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  // Set just before we clear the cart and leave for Paystack, so the
  // "no shipping details, go back" guard below doesn't fight the redirect.
  const leavingRef = useRef(false);

  // Same flat placeholder used on the checkout (shipping) page — no real
  // rate calculation exists yet.
  const shippingFee = items.length > 0 ? 500 : 0;
  const total = subtotal + shippingFee;

  // Shipping details live in the previous checkout step and are only
  // carried over via CheckoutProvider — if they're missing (direct nav,
  // a stale bookmark, sessionStorage cleared) there's nothing valid to
  // submit an order with, so send the person back to fill them in.
  useEffect(() => {
    if (hydrated && !shipping && !leavingRef.current) {
      router.replace("/checkout");
    }
  }, [hydrated, shipping, router]);

  async function startPayment(paymentMethod: "CARD" | "BANK_TRANSFER") {
    if (!shipping || items.length === 0) return;
    setPlacingOrder(true);
    setOrderError(null);

    // 1. Create the order. It reserves the stock and waits for payment.
    let orderId: string;
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((item) => ({
            productId: item.productId,
            qty: item.qty,
          })),
          shipping,
          paymentMethod,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOrderError(data?.error ?? "Something went wrong placing your order.");
        setPlacingOrder(false);
        return;
      }
      orderId = data.id;
    } catch {
      setOrderError("Couldn't reach the server. Please try again.");
      setPlacingOrder(false);
      return;
    }

    // The order now exists and holds its stock, so the cart and the
    // in-progress shipping details have done their job.
    leavingRef.current = true;
    clearShipping();
    clearCart();

    // 2. Send the customer to Paystack to pay. If that can't start, the
    // confirmation page shows the order as unpaid with a "Pay now" button.
    try {
      const res = await fetch(`/api/orders/${orderId}/pay`, { method: "POST" });
      const data = await res.json().catch(() => null);
      if (res.ok && typeof data?.authorizationUrl === "string") {
        window.location.assign(data.authorizationUrl);
        return; // stay in the "redirecting" state until the page unloads
      }
    } catch {
      // fall through to the confirmation page
    }
    router.push(`/checkout/confirmation?order=${orderId}`);
  }

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-12">
      <CheckoutStepper currentStep={2} />
      <h1 className="font-display text-3xl text-aubergine mb-8">
        Payment Method
      </h1>

      <div className="space-y-4 mb-8">
        <button
          type="button"
          onClick={() => setMethod("card")}
          className={`w-full flex items-center gap-4 rounded-xl border-[1.6px] bg-white p-6 text-left transition-colors ${
            method === "card"
              ? "border-aubergine shadow-sm"
              : "border-aubergine/10"
          }`}
        >
          <span
            className={`w-5 h-5 rounded-full border-[1.6px] shrink-0 flex items-center justify-center ${
              method === "card" ? "border-magenta-deep" : "border-aubergine/30"
            }`}
          >
            {method === "card" && (
              <span className="w-2.5 h-2.5 rounded-full bg-magenta-deep" />
            )}
          </span>
          <CreditCard className="text-aubergine/60 shrink-0" size={20} />
          <span className="flex-1">
            <span className="block font-display font-medium text-charcoal">
              Pay with Card
            </span>
            <span className="block text-xs text-charcoal-soft mt-1">
              Debit or Credit card (Visa, Verve or Mastercard)
            </span>
          </span>
          <span className="hidden sm:flex items-center gap-2 shrink-0">
            <span className="rounded-sm bg-white px-2 py-1 text-[10px] font-bold italic text-[#1434CB] border border-charcoal/10">
              VISA
            </span>
            <span className="w-6 h-4 rounded-full bg-[#EB001B] -mr-2" />
            <span className="w-6 h-4 rounded-full bg-[#F79E1B] opacity-80" />
            <span className="rounded-sm bg-[#DC2626] px-2 py-1 text-[10px] font-bold text-white ml-2">
              Verve
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => setMethod("bank-transfer")}
          className={`w-full flex items-center gap-4 rounded-xl border-[1.6px] bg-white p-6 text-left transition-colors ${
            method === "bank-transfer"
              ? "border-aubergine shadow-sm"
              : "border-aubergine/10"
          }`}
        >
          <span
            className={`w-5 h-5 rounded-full border-[1.6px] shrink-0 flex items-center justify-center ${
              method === "bank-transfer"
                ? "border-magenta-deep"
                : "border-aubergine/30"
            }`}
          >
            {method === "bank-transfer" && (
              <span className="w-2.5 h-2.5 rounded-full bg-magenta-deep" />
            )}
          </span>
          <Building2 className="text-magenta-deep shrink-0" size={20} />
          <span className="flex-1">
            <span className="block font-display font-medium text-aubergine">
              Pay with Bank Transfer
            </span>
            <span className="block text-xs text-charcoal-soft mt-1">
              Secure transfer via Paystack
            </span>
          </span>
        </button>

        {/*
          Disabled: "Port Harcourt only" is a static hint here, not wired to
          the delivery-location value collected on the previous checkout
          step — there's no shared state persisting form answers across
          checkout pages yet, so this can't actually gate on the real
          answer. Treat as visual-only until that's built.
        */}
        <div className="w-full flex items-center gap-4 rounded-xl border border-aubergine/10 bg-cream/30 p-6 opacity-60 cursor-not-allowed">
          <span className="w-5 h-5 rounded-full border-[1.6px] border-aubergine/30 shrink-0" />
          <Truck className="text-aubergine/60 shrink-0" size={20} />
          <span className="flex-1">
            <span className="block font-display font-medium text-charcoal">
              Pay on Delivery
            </span>
            <span className="block text-xs text-charcoal-soft mt-1">
              Pay when you receive your order
            </span>
          </span>
          <span className="rounded-full bg-aubergine/5 px-3 py-1 text-[10px] font-medium text-aubergine shrink-0">
            Port Harcourt only
          </span>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-aubergine/10 shadow-sm p-6 sm:p-8 mb-8">
        <div className="flex items-center justify-between flex-wrap gap-3 mb-2">
          <h2 className="font-display text-xl text-aubergine">
            {method === "bank-transfer" ? "Paystack Bank Transfer" : "Pay with Card"}
          </h2>
          {method === "bank-transfer" && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-magenta-light/10 px-3 py-1 text-xs font-medium text-magenta-deep">
              <Zap size={12} />
              Usually under 60s
            </span>
          )}
        </div>
        <p className="text-sm text-charcoal-soft mb-6">
          {method === "bank-transfer"
            ? "You will be redirected to Paystack to complete your bank transfer securely."
            : "You will be redirected to Paystack to enter your card details securely. We never see or store your card number."}
        </p>

        <ul className="space-y-3 mb-6">
          {[
            { icon: Zap, text: "Instant payment confirmation" },
            { icon: ShieldCheck, text: "Secure encryption for all transactions" },
            { icon: Clock, text: `Your items are held for ${HOLD_MINUTES} minutes while you pay` },
          ].map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-3">
              <span className="w-7 h-7 rounded-md bg-aubergine/5 flex items-center justify-center shrink-0">
                <Icon size={16} className="text-aubergine" />
              </span>
              <span className="text-sm text-charcoal">{text}</span>
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={() => void startPayment(method === "card" ? "CARD" : "BANK_TRANSFER")}
          disabled={placingOrder || items.length === 0}
          className="w-full flex items-center justify-center gap-2 rounded-lg bg-aubergine text-cream text-base font-medium py-4 hover:bg-aubergine-light transition-colors disabled:opacity-60"
        >
          {placingOrder ? "Taking you to Paystack..." : `Pay ${formatNaira(total)}`}
          {!placingOrder && <ArrowRight size={16} />}
        </button>
        {orderError && (
          <p
            role="alert"
            className="text-sm text-red-500 bg-red-50 border border-red-200 rounded-lg px-4 py-3 mt-4"
          >
            {orderError}
          </p>
        )}

        <div className="flex items-center justify-center gap-2 border-t border-aubergine/10 mt-6 pt-4 text-xs text-charcoal-soft">
          <Lock size={14} className="text-gold" />
          Your payment is encrypted and secure
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-aubergine/10 pt-6 mb-6">
        <Link
          href="/checkout"
          className="rounded-lg border border-aubergine px-8 py-3.5 text-base font-medium text-aubergine hover:bg-lavender-light/50 transition-colors"
        >
          Back to Shipping
        </Link>
      </div>

      <div className="bg-white rounded-xl border border-aubergine/10 shadow-sm overflow-hidden">
        <button
          type="button"
          onClick={() => setSummaryOpen((o) => !o)}
          className="w-full flex items-center justify-between p-4"
        >
          <span className="flex items-baseline gap-2">
            <span className="font-display text-lg text-aubergine">
              Order Summary
            </span>
            <span className="text-sm text-charcoal-soft">
              ({items.length} {items.length === 1 ? "item" : "items"})
            </span>
          </span>
          <span className="flex items-center gap-2">
            <span className="font-medium text-aubergine">
              {formatNaira(total)}
            </span>
            <ChevronDown
              size={18}
              className={`text-charcoal-soft transition-transform ${
                summaryOpen ? "rotate-180" : ""
              }`}
            />
          </span>
        </button>
        {summaryOpen && (
          <div className="border-t border-aubergine/10 p-4 space-y-3">
            {items.map((item) => (
              <div
                key={item.productId}
                className="flex items-center justify-between text-sm"
              >
                <span className="text-charcoal">
                  {item.name} × {item.qty}
                </span>
                <span className="text-aubergine font-medium">
                  {formatNaira(item.price * item.qty)}
                </span>
              </div>
            ))}
            <div className="flex items-center justify-between text-sm text-charcoal-soft pt-2 border-t border-aubergine/10">
              <span>Shipping</span>
              <span>{formatNaira(shippingFee)}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
