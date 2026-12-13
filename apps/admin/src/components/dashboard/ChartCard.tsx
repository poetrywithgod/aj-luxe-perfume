import type { ReactNode } from "react";

/**
 * White rounded card with the design's title row: heading, a hairline that
 * steps up slightly after the title, and a short cyan accent under it.
 */
export function ChartCard({
  title,
  action,
  children,
  className = "",
}: {
  title: string;
  /** Optional control shown at the right end of the title row (e.g. a year picker). */
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`flex min-h-[380px] min-w-0 flex-col rounded-3xl border border-black/[0.04] bg-white ${className}`}
    >
      <div className="px-4 pt-[22px]">
        <div className="flex min-h-5 items-center justify-between gap-3">
          <h2 className="px-[7px] text-[14px] font-medium text-[#1b1b1b] leading-5">
            {title}
          </h2>
          {action}
        </div>
        <svg aria-hidden="true" className="mt-[9px] block h-2 w-full">
          <polyline
            points="0,4.5 124,4.5 134,0.5 4000,0.5"
            fill="none"
            stroke="#d4d4d8"
            strokeWidth="1"
          />
          <rect x="0" y="3" width="30" height="3" rx="1.5" fill="#22d3ee" />
        </svg>
      </div>
      {children}
    </section>
  );
}

export function ChartLegend({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`mt-auto flex flex-wrap items-center justify-center gap-x-5 gap-y-2 px-8 pb-7 pt-1 text-[12px] leading-4 text-[#2b2b2b] ${className}`}
    >
      {children}
    </div>
  );
}

export function LegendSwatch({
  color,
  shape = "square",
  children,
}: {
  color: string;
  shape?: "square" | "dot" | "halo-dot";
  children: ReactNode;
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {shape === "halo-dot" ? (
        <span
          className="inline-flex size-[14px] items-center justify-center rounded-full"
          style={{ backgroundColor: `${color}40` }}
        >
          <span className="size-[7px] rounded-full" style={{ backgroundColor: color }} />
        </span>
      ) : (
        <span
          className={`inline-block size-2 ${shape === "dot" ? "rounded-full" : "rounded-[2px]"}`}
          style={{ backgroundColor: color }}
        />
      )}
      {children}
    </span>
  );
}
