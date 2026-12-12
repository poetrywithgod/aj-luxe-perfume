import { formatNgn } from "@/lib/format";
import type { OrderDetail, PaymentMethodValue } from "@/lib/order-types";
import { OrderStatusBadge } from "./OrderStatusBadge";

const PAYMENT_LABELS: Record<PaymentMethodValue, string> = {
  CARD: "Card",
  BANK_TRANSFER: "Bank transfer",
  PAY_ON_DELIVERY: "Pay on delivery",
};

const WHEN = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
  timeZone: "Africa/Lagos",
});

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-white p-5">
      <h3 className="mb-3 text-[14px] font-semibold text-[#111]">{title}</h3>
      {children}
    </section>
  );
}

/**
 * Read-only order summary. A stand-in until the order details design arrives —
 * it shows what's needed to fulfil an order but can't change its status yet.
 */
export function OrderDetails({ order }: { order: OrderDetail }) {
  return (
    <div className="space-y-4 px-6 pb-10 pt-8 text-[13px] text-[#1b1b1b] sm:px-12">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <OrderStatusBadge status={order.status} />
        <span>{WHEN.format(new Date(order.createdAt))}</span>
        <span>Payment: {PAYMENT_LABELS[order.paymentMethod]}</span>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Block title="Customer">
          <p className="font-medium">
            {order.firstName} {order.lastName}
          </p>
          <p className="mt-1 break-all">{order.email}</p>
          <p className="mt-1">{order.phone}</p>
        </Block>
        <Block title="Delivery address">
          <p>{order.address}</p>
          <p className="mt-1">
            {order.city}, {order.state}
          </p>
          {order.customerNote ? (
            <p className="mt-3 rounded-lg bg-surface px-3 py-2 text-[12px] text-[#52525b]">
              Note: {order.customerNote}
            </p>
          ) : null}
        </Block>
      </div>

      <Block title={`Items (${order.items.reduce((n, i) => n + i.quantity, 0)})`}>
        <ul className="divide-y divide-[#ececec]">
          {order.items.map((item) => (
            <li key={item.id} className="flex items-center gap-4 py-3 first:pt-0 last:pb-0">
              {item.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.image} alt="" className="size-12 shrink-0 rounded-md bg-surface object-cover" />
              ) : (
                <span aria-hidden="true" className="size-12 shrink-0 rounded-md bg-blush" />
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{item.name}</span>
                <span className="text-[12px] text-[#52525b]">
                  {item.quantity} × {formatNgn(item.priceEach)}
                </span>
              </span>
              <span className="whitespace-nowrap font-medium">
                {formatNgn(item.quantity * item.priceEach)}
              </span>
            </li>
          ))}
        </ul>

        <dl className="mt-4 space-y-1.5 border-t border-[#ececec] pt-4 text-[13px]">
          <div className="flex justify-between">
            <dt className="text-[#52525b]">Subtotal</dt>
            <dd>{formatNgn(order.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-[#52525b]">Shipping</dt>
            <dd>{formatNgn(order.shippingFee)}</dd>
          </div>
          {order.discount > 0 ? (
            <div className="flex justify-between">
              <dt className="text-[#52525b]">Discount</dt>
              <dd>-{formatNgn(order.discount)}</dd>
            </div>
          ) : null}
          <div className="flex justify-between pt-1 text-[15px] font-semibold">
            <dt>Total</dt>
            <dd>{formatNgn(order.total)}</dd>
          </div>
        </dl>
      </Block>
    </div>
  );
}
