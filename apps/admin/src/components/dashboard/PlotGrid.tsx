import type { ReactNode } from "react";
import { clamp } from "./chart-utils";

const GRID_COLOR = "#c9c9cf";
const TEXT_COLOR = "#2b2b2b";

/** Dotted gridlines, y-axis labels (one or both sides) and category labels. */
export function PlotGrid({
  left,
  top,
  width,
  height,
  categories,
  leftLabels,
  rightLabels,
}: {
  left: number;
  top: number;
  width: number;
  height: number;
  categories: string[];
  /** Labels from the bottom (0) to the top gridline. */
  leftLabels: string[];
  rightLabels?: string[];
}) {
  const rows = leftLabels.length - 1;
  const band = width / categories.length;
  const bottom = top + height;
  const rowY = (i: number) => bottom - (i / rows) * height;

  return (
    <g fontSize={12} fill={TEXT_COLOR}>
      {leftLabels.map((_, i) => (
        <line
          key={`h-${i}`}
          x1={left}
          x2={left + width}
          y1={rowY(i) + 0.5}
          y2={rowY(i) + 0.5}
          stroke={GRID_COLOR}
          strokeDasharray="2 3"
        />
      ))}
      {Array.from({ length: categories.length + 1 }, (_, i) => (
        <line
          key={`v-${i}`}
          x1={left + i * band + 0.5}
          x2={left + i * band + 0.5}
          y1={top}
          y2={bottom}
          stroke={GRID_COLOR}
          strokeDasharray="2 3"
        />
      ))}
      {leftLabels.map((label, i) => (
        <text key={`l-${i}`} x={left - 8} y={rowY(i) + 4} textAnchor="end">
          {label}
        </text>
      ))}
      {rightLabels?.map((label, i) => (
        <text key={`r-${i}`} x={left + width + 8} y={rowY(i) + 4} textAnchor="start">
          {label}
        </text>
      ))}
      {categories.map((label, i) => (
        <text
          key={`c-${i}`}
          x={left + (i + 0.5) * band}
          y={bottom + 15}
          textAnchor="middle"
        >
          {label}
        </text>
      ))}
    </g>
  );
}

/** Floating tooltip box, positioned in the chart container's pixel space. */
export function ChartTooltip({
  x,
  y,
  containerWidth,
  children,
}: {
  x: number;
  y: number;
  containerWidth: number;
  children: ReactNode;
}) {
  return (
    <div
      className="pointer-events-none absolute z-10 min-w-[84px] rounded-[4px] border border-[#d4d4d8] bg-white px-2 py-1.5 shadow-[0_2px_6px_rgba(0,0,0,0.08)]"
      style={{
        left: clamp(x, 64, containerWidth - 64),
        top: Math.max(0, y),
        transform: "translateX(-50%)",
      }}
    >
      {children}
    </div>
  );
}
