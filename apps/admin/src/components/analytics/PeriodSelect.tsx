"use client";

import { ChevronDown } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { analyticsHref } from "@/lib/analytics-types";
import { DASHBOARD_RANGES, type DashboardRange } from "@/lib/dashboard-types";

/** The purple "This Month" pill: picks the period for the cards, pies and best sellers. */
export function PeriodSelect({
  range,
  year,
  currentYear,
}: {
  range: DashboardRange;
  year: number;
  currentYear: number;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <label className="relative inline-flex" aria-busy={pending}>
      <span className="sr-only">Time period</span>
      <select
        value={range}
        onChange={(e) => {
          const next = e.target.value as DashboardRange;
          startTransition(() =>
            router.push(analyticsHref({ range: next, year, currentYear }), { scroll: false }),
          );
        }}
        className="h-[31px] cursor-pointer appearance-none rounded-lg bg-magenta-deep pl-3 pr-8 text-[13px] text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-magenta-deep"
      >
        {DASHBOARD_RANGES.map((r) => (
          <option key={r.value} value={r.value} className="text-[#1b1b1b]">
            {r.label}
          </option>
        ))}
      </select>
      <ChevronDown
        size={14}
        aria-hidden="true"
        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-white"
      />
    </label>
  );
}
