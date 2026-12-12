"use client";

import { useState } from "react";
import { formatPercent } from "@/lib/format";
import { ChartCard, ChartLegend, LegendSwatch } from "./ChartCard";
import { clamp } from "./chart-utils";
import { useElementWidth } from "./useElementWidth";

export type PieSlice = {
  key: string;
  /** Name printed on the callout, e.g. "Male Fragrance". */
  callout: string;
  /** Name in the legend, e.g. "Male". */
  legend: string;
  value: number;
  color: string;
};

const HEIGHT = 244;
const CENTER_Y = 138;
const MAX_RADIUS = 105;
const ELBOW = 16;
const CALLOUT_GAP = 42;
const CALLOUT_TOP = 24;
const MARGIN_LEFT = 35;
const MARGIN_RIGHT = 25;

type Arc = PieSlice & { start: number; end: number; mid: number; pct: number };
type Callout = { arc: Arc; side: "left" | "right"; edgeX: number; edgeY: number; elbowX: number; y: number };

/**
 * Pie chart whose slices carry "spider-leg" callouts (name, count and share)
 * and an optional total in the middle, drawn as plain SVG. Slices should be
 * passed largest-first; they run clockwise from 12 o'clock.
 */
export function SpiderPie({
  title,
  slices,
  centerLabel,
  emptyLabel = "Nothing sold in this period",
  legendOrder,
}: {
  title: string;
  slices: PieSlice[];
  centerLabel?: string;
  emptyLabel?: string;
  /** Keys in the order the legend should list them (slices are largest-first). */
  legendOrder?: readonly string[];
}) {
  const [ref, width] = useElementWidth<HTMLDivElement>(483);
  const [active, setActive] = useState<string | null>(null);

  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  const cx = width / 2;
  const radius = clamp((width - 2 * (MARGIN_LEFT + 95)) / 2, 60, MAX_RADIUS);
  const point = (angle: number, r: number) => {
    const rad = (angle * Math.PI) / 180;
    return { x: cx + r * Math.sin(rad), y: CENTER_Y - r * Math.cos(rad) };
  };

  const arcs: Arc[] = slices.map((slice, index) => {
    const before = slices.slice(0, index).reduce((sum, s) => sum + s.value, 0);
    const start = total > 0 ? (before / total) * 360 : 0;
    const sweep = total > 0 ? (slice.value / total) * 360 : 0;
    return {
      ...slice,
      start,
      end: start + sweep,
      mid: start + sweep / 2,
      pct: total > 0 ? (slice.value / total) * 100 : 0,
    };
  });

  const callouts: Callout[] = arcs.map((arc) => {
    const edge = point(arc.mid, radius);
    const out = point(arc.mid, radius + ELBOW);
    return {
      arc,
      side: out.x >= cx ? "right" : "left",
      edgeX: edge.x,
      edgeY: edge.y,
      elbowX: out.x,
      y: out.y,
    };
  });

  // Keep callouts on the same side from stacking on top of each other.
  for (const side of ["left", "right"] as const) {
    const group = callouts.filter((c) => c.side === side).sort((a, b) => a.y - b.y);
    let previous = CALLOUT_TOP - CALLOUT_GAP;
    for (const callout of group) {
      callout.y = Math.max(callout.y, previous + CALLOUT_GAP, CALLOUT_TOP);
      previous = callout.y;
    }
    let next = HEIGHT - 20 + CALLOUT_GAP;
    for (const callout of [...group].reverse()) {
      callout.y = Math.min(callout.y, next - CALLOUT_GAP);
      next = callout.y;
    }
  }

  const sliceShape = (arc: Arc) => {
    if (arc.end - arc.start >= 359.99) {
      return <circle cx={cx} cy={CENTER_Y} r={radius} fill={arc.color} />;
    }
    const from = point(arc.start, radius);
    const to = point(arc.end, radius);
    const largeArc = arc.end - arc.start > 180 ? 1 : 0;
    return (
      <path
        d={`M${cx},${CENTER_Y} L${from.x},${from.y} A${radius},${radius} 0 ${largeArc} 1 ${to.x},${to.y} Z`}
        fill={arc.color}
      />
    );
  };

  const rank = (key: string) => {
    const index = legendOrder?.indexOf(key) ?? -1;
    return index === -1 ? Number.MAX_SAFE_INTEGER : index;
  };
  const legendSlices = legendOrder
    ? [...slices].sort((a, b) => rank(a.key) - rank(b.key))
    : slices;

  const ariaLabel =
    total > 0
      ? `${title}. ${arcs.map((a) => `${a.callout}: ${a.value} (${formatPercent(a.pct)})`).join("; ")}.`
      : `${title}. ${emptyLabel}.`;

  return (
    <ChartCard title={title}>
      <div ref={ref} className="mt-[3px] overflow-hidden">
        <svg width={width} height={HEIGHT} role="img" aria-label={ariaLabel} className="block">
          {total === 0 ? (
            <>
              <circle cx={cx} cy={CENTER_Y} r={radius} fill="#f4f4f5" />
              <text
                x={cx}
                y={CENTER_Y + 4}
                textAnchor="middle"
                fontSize={13}
                fill="#71717a"
              >
                {emptyLabel}
              </text>
            </>
          ) : (
            <>
              {callouts.map(({ arc, side, edgeX, edgeY, elbowX, y }) => {
                const labelX = side === "right" ? width - MARGIN_RIGHT : MARGIN_LEFT;
                const anchor = side === "right" ? "end" : "start";
                return (
                  <g key={`callout-${arc.key}`} fontSize={12}>
                    <polyline
                      points={`${edgeX},${edgeY} ${elbowX},${y} ${labelX},${y}`}
                      fill="none"
                      stroke={arc.color}
                      strokeWidth={1}
                    />
                    <text x={labelX} y={y - 6} textAnchor={anchor} fill="#2b2b2b">
                      {arc.callout}
                    </text>
                    <text x={labelX} y={y + 16} textAnchor={anchor} fill={arc.color}>
                      <tspan fontWeight={600}>{arc.value}</tspan>
                      <tspan dx={8} opacity={0.8}>
                        {formatPercent(arc.pct)}
                      </tspan>
                    </text>
                  </g>
                );
              })}

              {arcs.map((arc) => {
                const lift = active === arc.key ? point(arc.mid, 6) : { x: cx, y: CENTER_Y };
                return (
                  <g
                    key={`slice-${arc.key}`}
                    onMouseEnter={() => setActive(arc.key)}
                    onMouseLeave={() => setActive(null)}
                    style={{
                      transform: `translate(${lift.x - cx}px, ${lift.y - CENTER_Y}px)`,
                      transition: "transform 150ms ease-out",
                    }}
                  >
                    <title>{`${arc.callout}: ${arc.value} (${formatPercent(arc.pct)})`}</title>
                    {sliceShape(arc)}
                  </g>
                );
              })}

              {centerLabel && (
                <text
                  x={cx}
                  y={CENTER_Y + 8}
                  textAnchor="middle"
                  fontSize={24}
                  fontWeight={700}
                  fill="#fff"
                  pointerEvents="none"
                >
                  {centerLabel}
                </text>
              )}
            </>
          )}
        </svg>
      </div>

      <ChartLegend>
        {legendSlices.map((slice) => (
          <LegendSwatch key={slice.key} color={slice.color} shape="dot">
            {slice.legend}
          </LegendSwatch>
        ))}
      </ChartLegend>
    </ChartCard>
  );
}
