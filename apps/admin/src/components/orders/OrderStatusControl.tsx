"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ORDER_STATUS_LABELS,
  allowedStatusChanges,
  type OrderDetail,
} from "@/lib/order-types";
import type { OrderStatusValue } from "@/lib/dashboard-types";
import { OrderStatusBadge } from "./OrderStatusBadge";

/**
 * The status badge from the design, plus a small "Change" select next to it.
 * Cancelling asks for confirmation first because it puts the items back in stock
 * and can't be undone.
 */
export function OrderStatusControl({
  orderId,
  status,
  unitCount,
}: {
  orderId: string;
  status: OrderDetail["status"];
  unitCount: number;
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const options = allowedStatusChanges(status);

  async function change(next: OrderStatusValue) {
    if (
      next === "CANCELLED" &&
      !window.confirm(
        `Cancel this order? The ${unitCount} item${unitCount === 1 ? "" : "s"} will go back into stock. This can't be undone.`,
      )
    ) {
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        setError(data?.error ?? "Could not update the order. Try again.");
        return;
      }
      router.refresh();
    } catch {
      setError("Network problem. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <OrderStatusBadge status={status} />
        {options.length > 0 ? (
          <label className="inline-flex items-center gap-2 text-[12px] text-[#52525b]">
            <span className="sr-only sm:not-sr-only">Change to</span>
            <select
              value=""
              disabled={saving}
              onChange={(e) => {
                const value = e.target.value as OrderStatusValue;
                if (value) void change(value);
              }}
              className="h-8 rounded-lg border border-[#d9d9de] bg-white px-2 text-[12px] text-[#1b1b1b] focus-visible:outline-2 focus-visible:outline-magenta-deep disabled:opacity-60"
            >
              <option value="">{saving ? "Saving…" : "Select…"}</option>
              {options.map((s) => (
                <option key={s} value={s}>
                  {ORDER_STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>
      {error ? (
        <p role="alert" className="mt-2 text-[12px] text-negative">
          {error}
        </p>
      ) : null}
    </div>
  );
}
