import { formatSignedPercent } from "@/lib/format";
import type { CustomerStats } from "@/lib/customer-types";

const CARD =
  "flex min-h-[132px] flex-col justify-center rounded-2xl border border-black/[0.04] bg-white px-7 py-6 sm:h-[165px] sm:w-[187px]";

function growthColor(pct: number) {
  return pct > 0 ? "text-positive" : pct < 0 ? "text-negative" : "text-[#52525b]";
}

export function CustomerStatsCards({ stats }: { stats: CustomerStats }) {
  const fmt = new Intl.NumberFormat("en-NG");
  const change = stats.signupChangePct;
  return (
    <div className="grid grid-cols-1 gap-4 sm:flex sm:justify-between">
      <section className={CARD} aria-label="Total customers">
        <h3 className="text-[17px] font-medium text-[#1b1b1b]">Total Customer</h3>
        <p className="mt-2 text-[30px] font-semibold leading-9 text-[#111]">
          {fmt.format(stats.totalCustomers)}
        </p>
        <p className="mt-0.5 text-[12px] text-[#1b1b1b]">
          {change !== null ? (
            <span className={growthColor(change)}>{formatSignedPercent(change)}</span>
          ) : null}
          (30 days)
        </p>
      </section>
      <section className={CARD} aria-label="VIP customers">
        <h3 className="text-[17px] font-medium text-[#1b1b1b]">VIP Customer</h3>
        <p className="mt-2 text-[30px] font-semibold leading-9 text-[#111]">
          {fmt.format(stats.vipCustomers)}
        </p>
      </section>
      <section className={CARD} aria-label="New customers">
        <h3 className="text-[17px] font-medium text-[#1b1b1b]">New Customers</h3>
        <p className="mt-2 text-[30px] font-semibold leading-9 text-[#111]">
          {fmt.format(stats.newCustomers)}
        </p>
      </section>
    </div>
  );
}
