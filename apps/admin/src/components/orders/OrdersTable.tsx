import { Eye } from "lucide-react";
import Link from "next/link";
import { formatNgn, formatOrderDate } from "@/lib/format";
import type { OrderRow } from "@/lib/order-types";
import { ordersHref } from "@/lib/orders-url";
import { OrderStatusBadge } from "./OrderStatusBadge";

const TH = "whitespace-nowrap px-3 py-[22px] text-left text-[13px] font-semibold leading-4 text-[#111]";
const TD = "px-3 text-[12px] text-[#1b1b1b]";

export function OrdersTable({
  rows,
  query,
  page,
}: {
  rows: OrderRow[];
  query: string;
  page: number;
}) {
  return (
    <div className="overflow-x-auto rounded-2xl bg-white md:min-h-[744px]">
      <table className="w-full min-w-[980px] border-collapse">
        <thead>
          <tr className="border-b border-[#ececec]">
            <th scope="col" className={`${TH} pl-6`}>Order ID</th>
            <th scope="col" className={TH}>Customer</th>
            <th scope="col" className={TH}>Email</th>
            <th scope="col" className={TH}>Total Price</th>
            <th scope="col" className={TH}>Date Ordered</th>
            <th scope="col" className={TH}>Total Item</th>
            <th scope="col" className={`${TH} text-center`}>Status</th>
            <th scope="col" className={`${TH} pr-6 text-center`}>Action</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={8} className="px-6 py-16 text-center text-[14px] text-[#71717a]">
                {query ? `No orders match “${query}”.` : "No orders yet."}
              </td>
            </tr>
          ) : (
            rows.map((o) => (
              <tr key={o.id} className="h-[85px] border-b border-[#ececec]">
                <td className={`${TD} pl-6`}>
                  <span className="break-all">#{o.orderNumber}</span>
                </td>
                <td className={TD}>
                  <span className="line-clamp-2 max-w-[130px]">{o.customerName}</span>
                </td>
                <td className={TD}>
                  <span className="line-clamp-2 max-w-[190px] break-all">{o.email}</span>
                </td>
                <td className={`${TD} whitespace-nowrap`}>{formatNgn(o.total)}</td>
                <td className={`${TD} whitespace-nowrap`}>{formatOrderDate(o.createdAt)}</td>
                <td className={TD}>{o.itemCount}</td>
                <td className="px-3 text-center">
                  <OrderStatusBadge status={o.status} />
                </td>
                <td className="px-3 pr-6 text-center">
                  <Link
                    href={ordersHref({ q: query, page, view: o.id })}
                    scroll={false}
                    aria-label={`View order ${o.orderNumber}`}
                    className="inline-flex size-9 items-center justify-center rounded-lg text-[#1b1b1b] transition-colors hover:bg-blush hover:text-magenta-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-magenta-deep"
                  >
                    <Eye size={20} strokeWidth={1.5} />
                  </Link>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
