"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { DASHBOARD_RANGES, type DashboardRange } from "@/lib/dashboard-types";

/**
 * Today / This Week / This Month switch. The range lives in the URL
 * (?range=week) so it survives refreshes and can be shared; the clicked pill
 * lights up immediately while the new numbers load.
 */
export function RangeTabs({ value }: { value: DashboardRange }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [optimistic, setOptimistic] = useOptimistic(value);

  function select(next: DashboardRange) {
    if (next === optimistic) return;
    startTransition(() => {
      setOptimistic(next);
      router.push(next === "month" ? "/" : `/?range=${next}`, { scroll: false });
    });
  }

  return (
    <div
      role="group"
      aria-label="Time range"
      aria-busy={isPending}
      className="flex items-center gap-4"
    >
      {DASHBOARD_RANGES.map((range) => {
        const selected = optimistic === range.value;
        return (
          <button
            key={range.value}
            type="button"
            aria-pressed={selected}
            onClick={() => select(range.value)}
            className={`h-[31px] rounded-md px-2.5 text-[13px] transition-colors ${
              selected
                ? "bg-magenta-deep text-white"
                : "bg-white text-[#1b1b1b] hover:bg-lavender-light/60"
            }`}
          >
            {range.label}
          </button>
        );
      })}
    </div>
  );
}
