"use client";

import { useState, type ReactNode } from "react";
import { ChartCard, ChartLegend, LegendSwatch } from "@/components/dashboard/ChartCard";
import { niceScale } from "@/components/dashboard/chart-utils";
import { ChartTooltip, PlotGrid } from "@/components/dashboard/PlotGrid";
import { useElementWidth } from "@/components/dashboard/useElementWidth";
import type { MonthlyPoint } from "@/lib/dashboard-types";
import { formatCompact, formatNaira } from "@/lib/format";

const HEIGHT = 256;
const PLOT_TOP = 14;
const PLOT_HEIGHT = 219;
const MARGIN_LEFT = 54;
const MARGIN_RIGHT = 26;

const BLUE = "#6b7bf7";

/** Month-by-month sales line for one year; hover a month for its sales and order count. */
export function SalesTrendChart({
  data,
  year,
  action,
}: {
  data: MonthlyPoint[];
  year: number;
  action?: ReactNode;
}) {
  const [ref, width] = useElementWidth<HTMLDivElement>(900);
  const [active, setActive] = useState<number | null>(null);

  const scale = niceScale(Math.max(0, ...data.map((d) => d.sales)), { floor: 5000 });
  const plotWidth = Math.max(width - MARGIN_LEFT - MARGIN_RIGHT, 40);
  const band = plotWidth / data.length;
  const yBase = PLOT_TOP + PLOT_HEIGHT;
  const yFor = (value: number) => yBase - (value / scale.max) * PLOT_HEIGHT;
  const xFor = (i: number) => MARGIN_LEFT + (i + 0.5) * band;
  const isEmpty = data.every((d) => d.sales === 0 && d.orders === 0);

  const activePoint = active == null ? null : data[active];
  const ariaLabel = `Sales by month for ${year}. ${data
    .map((d) => `${d.fullLabel}: ${formatNaira(d.sales)} from ${d.orders} orders`)
    .join("; ")}.`;

  return (
    <ChartCard title="Sales Trend" action={action}>
      <div ref={ref} className="relative mt-[11px] overflow-hidden">
        <svg
          width={width}
          height={HEIGHT}
          role="img"
          aria-label={ariaLabel}
          onMouseLeave={() => setActive(null)}
          className="block"
        >
          <PlotGrid
            left={MARGIN_LEFT}
            top={PLOT_TOP}
            width={plotWidth}
            height={PLOT_HEIGHT}
            categories={data.map((d) => d.label)}
            leftLabels={scale.ticks.map(formatCompact)}
          />

          {!isEmpty && (
            <>
              <polyline
                points={data.map((d, i) => `${xFor(i)},${yFor(d.sales)}`).join(" ")}
                fill="none"
                stroke={BLUE}
                strokeWidth={1}
                strokeLinejoin="round"
              />
              {data.map((d, i) => (
                <g key={d.fullLabel}>
                  <circle cx={xFor(i)} cy={yFor(d.sales)} r={active === i ? 10 : 8} fill={BLUE} opacity={0.2} />
                  <circle cx={xFor(i)} cy={yFor(d.sales)} r={3.5} fill={BLUE} />
                </g>
              ))}
            </>
          )}

          {isEmpty && (
            <text
              x={MARGIN_LEFT + plotWidth / 2}
              y={PLOT_TOP + PLOT_HEIGHT / 2}
              textAnchor="middle"
              fontSize={13}
              fill="#71717a"
            >
              No orders recorded in {year}
            </text>
          )}

          {data.map((d, i) => (
            <rect
              key={`hit-${d.fullLabel}`}
              x={MARGIN_LEFT + i * band}
              y={PLOT_TOP}
              width={band}
              height={PLOT_HEIGHT}
              fill="transparent"
              onMouseEnter={() => setActive(i)}
              onClick={() => setActive(i)}
            />
          ))}
        </svg>

        {activePoint && active != null && (
          <ChartTooltip x={xFor(active)} y={yFor(activePoint.sales) - 74} containerWidth={width}>
            <p className="text-[12px] leading-4 text-[#2b2b2b]">{activePoint.fullLabel}</p>
            <p className="text-[11px] leading-4 text-magenta-deep">
              Sales: {formatCompact(activePoint.sales)}
            </p>
            <p className="text-[11px] leading-4 text-magenta-deep">Orders: {activePoint.orders}</p>
          </ChartTooltip>
        )}
      </div>

      <ChartLegend>
        <LegendSwatch color={BLUE} shape="halo-dot">
          {year}
        </LegendSwatch>
      </ChartLegend>
    </ChartCard>
  );
}
