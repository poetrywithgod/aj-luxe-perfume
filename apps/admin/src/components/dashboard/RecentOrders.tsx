import Link from "next/link";
import type { OrderStatusValue, RecentOrder } from "@/lib/dashboard-types";
import { formatNaira } from "@/lib/format";

const STATUS: Record<OrderStatusValue, { label: string; className: string }> = {
  PENDING: { label: "Pending", className: "text-[#ff8a4c]" },
  PREPARING: { label: "Preparing", className: "text-magenta-deep" },
  SHIPPED: { label: "Shipped", className: "text-[#0a7cf2]" },
  DELIVERED: { label: "Delivered", className: "text-[#16a34a]" },
  CANCELLED: { label: "Cancelled", className: "text-negative" },
  AWAITING_PAYMENT: { label: "Awaiting Payment", className: "text-[#8a6100]" },
};

// Three 118px columns then whatever is left for Status (as in the design).
const ROW =
  "grid h-[78px] grid-cols-[repeat(3,minmax(0,118px))_minmax(0,1fr)] items-center border-b border-[#ececec] px-[25px]";

export function RecentOrders({
  orders,
  total,
}: {
  orders: RecentOrder[];
  total: number;
}) {
  return (
    <section className="flex min-h-[555px] min-w-0 flex-col rounded-3xl border border-black/[0.04] bg-white">
      <h2 className="px-6 pb-[28px] pt-[30px] text-[17px] font-medium leading-5 text-[#1b1b1b]">
        Recent Orders
      </h2>

      {/* Scrolls sideways inside the card on phones instead of widening the page. */}
      <div
        role="table"
        aria-label="Recent orders"
        className="mx-1.5 overflow-x-auto border-t border-[#ececec]"
      >
        <div role="rowgroup" className="min-w-[440px]">
          <div role="row" className={`${ROW} text-[14px] text-[#1b1b1b]`}>
            <span role="columnheader">Order ID</span>
            <span role="columnheader">Customer</span>
            <span role="columnheader">Amount</span>
            <span role="columnheader">Status</span>
          </div>

          {orders.length === 0 ? (
            <p className="px-8 py-10 text-center text-[14px] text-[#71717a]">
              No orders in this period yet.
            </p>
          ) : (
            orders.map((order) => {
              const status = STATUS[order.status];
              return (
                <div role="row" key={order.id} className={ROW}>
                  <span
                    role="cell"
                    className="truncate text-[12px] text-[#1b1b1b]"
                    title={order.orderNumber}
                  >
                    #{order.orderNumber}
                  </span>
                  <span
                    role="cell"
                    className="truncate text-[12px] text-[#1b1b1b]"
                    title={order.customerName}
                  >
                    {order.customerName}
                  </span>
                  <span role="cell" className="whitespace-nowrap text-[16px] text-[#1b1b1b]">
                    {formatNaira(order.total)}
                  </span>
                  <span role="cell" className={`text-[16px] ${status.className}`}>
                    {status.label}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>

      <p className="mt-auto px-[22px] pb-8 pt-8 text-[11px] text-[#1b1b1b]">
        <Link href="/orders" className="hover:underline">
          Showing {orders.length} of {total}
        </Link>
      </p>
    </section>
  );
}
