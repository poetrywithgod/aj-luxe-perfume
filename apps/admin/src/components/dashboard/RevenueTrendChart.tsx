"use client";

import { useState, type ReactNode } from "react";
import type { MonthlyPoint } from "@/lib/dashboard-types";
import { formatCompact, formatNaira } from "@/lib/format";
import { ChartCard, ChartLegend, LegendSwatch } from "./ChartCard";
import { monotonePath, niceScale } from "./chart-utils";
import { ChartTooltip, PlotGrid } from "./PlotGrid";
import { useElementWidth } from "./useElementWidth";

const HEIGHT = 256;
const PLOT_TOP = 14;
const PLOT_HEIGHT = 219;
const MARGIN_LEFT = 54;
const MARGIN_RIGHT = 26;

const GREEN = "#5ecb94";

export function RevenueTrendChart({
  data,
  action,
}: {
  data: MonthlyPoint[];
  /** Optional control for the card's title row (the Analytics page puts its year picker here). */
  action?: ReactNode;
}) {
  const [ref, width] = useElementWidth<HTMLDivElement>(483);
  const [active, setActive] = useState<number | null>(null);

  const scale = niceScale(Math.max(0, ...data.map((d) => d.revenue)), { floor: 5000 });
  const plotWidth = Math.max(width - MARGIN_LEFT - MARGIN_RIGHT, 40);
  const band = plotWidth / data.length;
  const yBase = PLOT_TOP + PLOT_HEIGHT;
  const yFor = (value: number) => yBase - (value / scale.max) * PLOT_HEIGHT;
  const xFor = (i: number) => MARGIN_LEFT + (i + 0.5) * band;
  const points = data.map((d, i) => ({ x: xFor(i), y: yFor(d.revenue) }));
  const isEmpty = data.every((d) => d.revenue === 0);

  const firstYear = data[0]?.year;
  const lastYear = data[data.length - 1]?.year;
  const yearLabel = firstYear === lastYear ? `${firstYear}` : `${firstYear} – ${lastYear}`;

  const activePoint = active == null ? null : data[active];
  const ariaLabel = `Revenue from delivered orders by month. ${data
    .map((d) => `${d.fullLabel}: ${formatNaira(d.revenue)}`)
    .join("; ")}.`;

  return (
    <ChartCard title="Revenue Trend" action={action}>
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
              <path d={monotonePath(points)} fill="none" stroke={GREEN} strokeWidth={1.5} />
              {points.map((point, i) => (
                <g key={data[i].fullLabel}>
                  <circle cx={point.x} cy={point.y} r={active === i ? 10 : 8} fill={GREEN} opacity={0.25} />
                  <circle cx={point.x} cy={point.y} r={4} fill={GREEN} />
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
              No delivered orders yet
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
          <ChartTooltip
            x={xFor(active)}
            y={yFor(activePoint.revenue) - 62}
            containerWidth={width}
          >
            <p className="text-[12px] leading-4 text-[#2b2b2b]">{activePoint.fullLabel}</p>
            <p className="text-[11px] leading-4 text-magenta-deep">
              Revenue: {formatNaira(activePoint.revenue)}
            </p>
          </ChartTooltip>
        )}
      </div>

      <ChartLegend>
        <LegendSwatch color={GREEN} shape="halo-dot">
          {yearLabel}
        </LegendSwatch>
      </ChartLegend>
    </ChartCard>
  );
}
