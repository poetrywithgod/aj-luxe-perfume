// Small, dependency-free helpers for the dashboard's hand-drawn SVG charts.

export type Scale = { max: number; step: number; ticks: number[] };

/**
 * Picks a "nice" axis maximum and evenly spaced ticks (tickCount intervals,
 * so tickCount + 1 gridlines including 0). With `integer`, steps are whole
 * numbers — used for order counts so the axis never reads 2.5 orders.
 */
export function niceScale(
  maxValue: number,
  { tickCount = 5, integer = false, floor = 1 }: { tickCount?: number; integer?: boolean; floor?: number } = {},
): Scale {
  const safeMax = maxValue > 0 ? Math.max(maxValue, floor) : floor;
  const rawStep = safeMax / tickCount;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const fraction = rawStep / magnitude;
  const allowed = integer ? [1, 2, 5, 10] : [1, 2, 2.5, 5, 10];
  const niceFraction = allowed.find((f) => fraction <= f) ?? 10;
  let step = niceFraction * magnitude;
  if (integer && step < 1) step = 1;
  const ticks = Array.from({ length: tickCount + 1 }, (_, i) => i * step);
  return { max: step * tickCount, step, ticks };
}

export type Point = { x: number; y: number };

/**
 * Smooth path through the points using monotone cubic interpolation, so the
 * curve never overshoots a data point (no phantom dips below zero).
 */
export function monotonePath(points: Point[]): string {
  const n = points.length;
  if (n === 0) return "";
  if (n === 1) return `M${points[0].x},${points[0].y}`;

  const dx: number[] = [];
  const slope: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx.push(points[i + 1].x - points[i].x);
    slope.push((points[i + 1].y - points[i].y) / dx[i]);
  }

  const tangent: number[] = new Array(n);
  tangent[0] = slope[0];
  tangent[n - 1] = slope[n - 2];
  for (let i = 1; i < n - 1; i++) {
    tangent[i] = slope[i - 1] * slope[i] <= 0 ? 0 : (slope[i - 1] + slope[i]) / 2;
  }
  for (let i = 0; i < n - 1; i++) {
    if (slope[i] === 0) {
      tangent[i] = 0;
      tangent[i + 1] = 0;
      continue;
    }
    const a = tangent[i] / slope[i];
    const b = tangent[i + 1] / slope[i];
    const sum = a * a + b * b;
    if (sum > 9) {
      const tau = 3 / Math.sqrt(sum);
      tangent[i] = tau * a * slope[i];
      tangent[i + 1] = tau * b * slope[i];
    }
  }

  let path = `M${points[0].x},${points[0].y}`;
  for (let i = 0; i < n - 1; i++) {
    const c1x = points[i].x + dx[i] / 3;
    const c1y = points[i].y + (tangent[i] * dx[i]) / 3;
    const c2x = points[i + 1].x - dx[i] / 3;
    const c2y = points[i + 1].y - (tangent[i + 1] * dx[i]) / 3;
    path += ` C${c1x},${c1y} ${c2x},${c2y} ${points[i + 1].x},${points[i + 1].y}`;
  }
  return path;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/** `useId()` output contains colons, which are awkward inside url(#…). */
export function svgSafeId(id: string): string {
  return id.replace(/[^a-zA-Z0-9_-]/g, "");
}
