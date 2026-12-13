import type { ReactNode } from "react";
import { formatSignedPercent } from "@/lib/format";

export function NairaIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M8 26V6l16 20V6" />
      <path d="M4 13h24M4 19h24" />
    </svg>
  );
}

export function KpiCard({
  icon,
  label,
  value,
  changePct,
  windowLabel,
  iconTone = "text-magenta-deep",
  footnote,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  /** undefined hides the change line entirely (e.g. Pending Delivery). */
  changePct?: number | null;
  windowLabel?: string;
  /** Tailwind text colour class for the icon. */
  iconTone?: string;
  /** Grey line shown instead of a change figure (e.g. "vs previous 30 days"). */
  footnote?: string;
}) {
  const showChange = changePct !== undefined;
  const tone =
    changePct == null || changePct === 0
      ? "text-[#71717a]"
      : changePct > 0
        ? "text-positive"
        : "text-negative";

  return (
    <div className="flex h-[165px] min-w-0 items-center justify-center gap-2.5 rounded-2xl border border-black/[0.04] bg-white px-2">
      <span className={`shrink-0 ${iconTone} [&>svg]:size-8`}>{icon}</span>
      <div className="min-w-0">
        <p className="text-[16px] font-medium leading-5 text-[#1b1b1b]">{label}</p>
        <p className="text-[26px] font-semibold leading-9 text-[#111]">{value}</p>
        {footnote ? (
          <p className="mt-0.5 whitespace-nowrap text-[12px] leading-4 text-[#71717a]">{footnote}</p>
        ) : null}
        {showChange && (
          <p className="mt-0.5 whitespace-nowrap text-[12px] leading-4">
            <span className={tone}>
              {changePct == null ? "—" : formatSignedPercent(changePct)}
            </span>
            <span className="text-[#71717a]">({windowLabel})</span>
          </p>
        )}
      </div>
    </div>
  );
}
