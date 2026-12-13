"use client";

import { ChevronDown } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { analyticsHref } from "@/lib/analytics-types";
import type { DashboardRange } from "@/lib/dashboard-types";

/** The "2026 ⌄" picker in the corner of each trend chart. Both charts follow the same year. */
export function YearSelect({
  year,
  years,
  range,
  currentYear,
}: {
  year: number;
  years: number[];
  range: DashboardRange;
  currentYear: number;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <label className="relative mr-1 inline-flex" aria-busy={pending}>
      <span className="sr-only">Year</span>
      <select
        value={year}
        disabled={years.length < 2}
        onChange={(e) => {
          const next = Number(e.target.value);
          startTransition(() =>
            router.push(analyticsHref({ range, year: next, currentYear }), { scroll: false }),
          );
        }}
        className="h-8 cursor-pointer appearance-none rounded-lg bg-[#f7f7f8] pl-4 pr-8 text-[13px] text-[#1b1b1b] focus-visible:outline-2 focus-visible:outline-magenta-deep disabled:cursor-default"
      >
        {years.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </select>
      <ChevronDown
        size={13}
        aria-hidden="true"
        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2"
      />
    </label>
  );
}
