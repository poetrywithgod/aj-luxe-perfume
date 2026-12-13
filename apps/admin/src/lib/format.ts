// Display helpers shared by the admin dashboard (and later pages).

const NGN_FORMAT = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 0 });

/** 18000 -> "Ngn 18,000" (matches the admin design). */
export function formatNaira(amount: number): string {
  return `Ngn ${NGN_FORMAT.format(Math.round(amount))}`;
}

/** 383000 -> "383k", 1250000 -> "1.25M", 950 -> "950". */
export function formatCompact(value: number): string {
  const abs = Math.abs(value);
  const trim = (n: number, digits: number) =>
    n.toFixed(digits).replace(/\.0+$|(\.\d*?)0+$/, "$1");
  if (abs >= 1_000_000_000) return `${trim(value / 1_000_000_000, 2)}B`;
  if (abs >= 1_000_000) return `${trim(value / 1_000_000, 2)}M`;
  if (abs >= 1_000) return `${trim(value / 1_000, 1)}k`;
  return String(Math.round(value * 100) / 100);
}

/** 75.234 -> "+75.2%", -3 -> "-3.0%". */
export function formatSignedPercent(pct: number): string {
  const sign = pct > 0 ? "+" : pct < 0 ? "-" : "";
  return `${sign}${Math.abs(pct).toFixed(1)}%`;
}

export function formatPercent(pct: number): string {
  return `${pct.toFixed(2)}%`;
}

/** 18000 -> "NGN 18,000" (the Products / Orders tables use capitals). */
export function formatNgn(amount: number): string {
  return `NGN ${NGN_FORMAT.format(Math.round(amount))}`;
}

const LAGOS_DATE = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "2-digit",
  timeZone: "Africa/Lagos",
});

/** Date as the Orders table shows it: 29-Jun-26 (store time, Africa/Lagos). */
export function formatOrderDate(value: Date | string): string {
  const parts = LAGOS_DATE.formatToParts(new Date(value));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("day")}-${get("month")}-${get("year")}`;
}

const LAGOS_LONG_DATE = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "Africa/Lagos",
});

/** Date as the customer profile shows it: 29-Jun-2026 (store time, Africa/Lagos). */
export function formatMemberSince(value: Date | string): string {
  const parts = LAGOS_LONG_DATE.formatToParts(new Date(value));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("day")}-${get("month")}-${get("year")}`;
}
