import type { OrderStats } from "@/lib/order-types";
import { formatSignedPercent } from "@/lib/format";

const CARD =
  "flex min-h-[132px] flex-col justify-center rounded-2xl border border-black/[0.04] bg-white px-7 py-6 sm:h-[165px] sm:w-[187px]";

function growthColor(pct: number) {
  return pct > 0 ? "text-positive" : pct < 0 ? "text-negative" : "text-[#52525b]";
}

export function OrderStatsCards({ stats }: { stats: OrderStats }) {
  const fmt = new Intl.NumberFormat("en-NG");
  const change = stats.totalOrdersChangePct;
  return (
    <div className="grid grid-cols-1 gap-4 sm:flex sm:justify-between">
      <section className={CARD} aria-label="Total orders">
        <h3 className="text-[17px] font-medium text-[#1b1b1b]">Total Orders</h3>
        <p className="mt-2 text-[30px] font-semibold leading-9 text-[#111]">
          {fmt.format(stats.totalOrders)}
        </p>
        <p className="mt-0.5 text-[12px] text-[#1b1b1b]">
          {change !== null ? (
            <span className={growthColor(change)}>{formatSignedPercent(change)}</span>
          ) : null}
          (30 days)
        </p>
      </section>
      <section className={CARD} aria-label="Total shipped">
        <h3 className="text-[17px] font-medium text-[#1b1b1b]">Total Shipped</h3>
        <p className="mt-2 text-[30px] font-semibold leading-9 text-[#111]">
          {fmt.format(stats.totalShipped)}
        </p>
      </section>
      <section className={CARD} aria-label="Pending orders">
        <h3 className="text-[17px] font-medium text-[#1b1b1b]">Pending Order</h3>
        <p className="mt-2 text-[30px] font-semibold leading-9 text-[#111]">
          {fmt.format(stats.pendingOrders)}
        </p>
      </section>
    </div>
  );
}
