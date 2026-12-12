"use client";

import { useId, useState } from "react";
import type { MonthlyPoint } from "@/lib/dashboard-types";
import { formatCompact, formatNaira } from "@/lib/format";
import { ChartCard, ChartLegend, LegendSwatch } from "./ChartCard";
import { niceScale, svgSafeId } from "./chart-utils";
import { ChartTooltip, PlotGrid } from "./PlotGrid";
import { useElementWidth } from "./useElementWidth";

const HEIGHT = 256;
const PLOT_TOP = 14;
const PLOT_HEIGHT = 219;
const MARGIN_LEFT = 53;
const MARGIN_RIGHT = 55;

const BLUE = "#6b7bf7";
const GREEN = "#5ccb91";
const ORANGE = "#f6a445";

export function SalesOrdersChart({ data }: { data: MonthlyPoint[] }) {
  const [ref, width] = useElementWidth<HTMLDivElement>(483);
  const [active, setActive] = useState<number | null>(null);
  const uid = svgSafeId(useId());

  const salesScale = niceScale(Math.max(0, ...data.map((d) => d.sales)), { floor: 5000 });
  const orderScale = niceScale(Math.max(0, ...data.map((d) => d.orders)), {
    integer: true,
    floor: 5,
  });

  const plotWidth = Math.max(width - MARGIN_LEFT - MARGIN_RIGHT, 40);
  const band = plotWidth / data.length;
  const yBase = PLOT_TOP + PLOT_HEIGHT;
  const salesY = (value: number) => yBase - (value / salesScale.max) * PLOT_HEIGHT;
  const ordersY = (value: number) => yBase - (value / orderScale.max) * PLOT_HEIGHT;
  const centerX = (i: number) => MARGIN_LEFT + (i + 0.5) * band;
  const barWidth = Math.min(16, band * 0.26);
  const isEmpty = data.every((d) => d.sales === 0 && d.orders === 0);

  const activePoint = active == null ? null : data[active];
  const ariaLabel = `Sales and orders for the last ${data.length} months. ${data
    .map((d) => `${d.fullLabel}: ${formatNaira(d.sales)} from ${d.orders} orders`)
    .join("; ")}.`;

  return (
    <ChartCard title="Sales & Orders">
      <div ref={ref} className="relative mt-[11px] overflow-hidden">
        <svg
          width={width}
          height={HEIGHT}
          role="img"
          aria-label={ariaLabel}
          onMouseLeave={() => setActive(null)}
          className="block"
        >
          <defs>
            <linearGradient id={`${uid}-blue`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={BLUE} />
              <stop offset="100%" stopColor={BLUE} stopOpacity="0.25" />
            </linearGradient>
            <linearGradient id={`${uid}-green`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={GREEN} />
              <stop offset="100%" stopColor={GREEN} stopOpacity="0.25" />
            </linearGradient>
          </defs>

          <PlotGrid
            left={MARGIN_LEFT}
            top={PLOT_TOP}
            width={plotWidth}
            height={PLOT_HEIGHT}
            categories={data.map((d) => d.label)}
            leftLabels={salesScale.ticks.map(formatCompact)}
            rightLabels={orderScale.ticks.map(formatCompact)}
          />

          {data.map((d, i) => {
            const cx = centerX(i);
            return (
              <g key={d.fullLabel}>
                {d.sales > 0 && (
                  <polygon
                    points={`${cx - barWidth},${yBase} ${cx},${yBase} ${cx - barWidth / 2},${salesY(d.sales)}`}
                    fill={`url(#${uid}-blue)`}
                  />
                )}
                {d.orders > 0 && (
                  <polygon
                    points={`${cx},${yBase} ${cx + barWidth},${yBase} ${cx + barWidth / 2},${ordersY(d.orders)}`}
                    fill={`url(#${uid}-green)`}
                  />
                )}
              </g>
            );
          })}

          {!isEmpty && (
            <>
              <polyline
                points={data.map((d, i) => `${centerX(i)},${salesY(d.sales)}`).join(" ")}
                fill="none"
                stroke={ORANGE}
                strokeWidth={1.5}
                strokeLinejoin="round"
              />
              {data.map((d, i) => {
                const cx = centerX(i);
                const cy = salesY(d.sales);
                return (
                  <polygon
                    key={`m-${d.fullLabel}`}
                    points={`${cx},${cy - 5} ${cx + 5},${cy} ${cx},${cy + 5} ${cx - 5},${cy}`}
                    fill="#fff"
                    stroke={ORANGE}
                    strokeWidth={1.5}
                  />
                );
              })}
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
              No orders recorded yet
            </text>
          )}

          {data.map((d, i) => (
            <rect
              key={`hit-${d.fullLabel}`}
              x={MARGIN_LEFT + i * band}
              y={PLOT_TOP}
              width={band}
              height={PLOT_HEIGHT}
              fill={active === i ? "rgba(107,123,247,0.07)" : "transparent"}
              onMouseEnter={() => setActive(i)}
              onClick={() => setActive(i)}
            />
          ))}
        </svg>

        {activePoint && active != null && (
          <ChartTooltip
            x={centerX(active)}
            y={salesY(activePoint.sales) - 78}
            containerWidth={width}
          >
            <p className="text-[12px] leading-4 text-[#2b2b2b]">{activePoint.fullLabel}</p>
            <p className="text-[11px] leading-4 text-magenta-deep">
              Sales: {formatNaira(activePoint.sales)}
            </p>
            <p className="text-[10px] leading-4 text-[#2b2b2b]">
              Orders: {activePoint.orders}
            </p>
          </ChartTooltip>
        )}
      </div>

      <ChartLegend>
        <LegendSwatch color={BLUE}>Sales</LegendSwatch>
        <LegendSwatch color={GREEN}>Orders</LegendSwatch>
      </ChartLegend>
    </ChartCard>
  );
}
