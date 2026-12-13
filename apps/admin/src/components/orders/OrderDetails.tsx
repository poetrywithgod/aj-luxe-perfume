import Link from "next/link";
import { formatOrderDate } from "@/lib/format";
import type { OrderDetail, PaymentMethodValue } from "@/lib/order-types";
import { OrderStatusControl } from "./OrderStatusControl";

const PAYMENT: Record<PaymentMethodValue, { label: string; note: string }> = {
  CARD: { label: "Card Payment", note: "Secured transaction" },
  BANK_TRANSFER: { label: "Bank Transfer", note: "Paid by direct transfer" },
  PAY_ON_DELIVERY: { label: "Pay on Delivery", note: "Customer pays when the order arrives" },
};

const NAIRA = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 0 });
const naira = (n: number) => `₦${NAIRA.format(Math.round(n))}`;
const ngn = (n: number) => `NGN ${NAIRA.format(Math.round(n))}`;

const LABEL = "text-[12px] text-[#1b1b1b]";
const VALUE = "mt-2 text-[14px] text-[#1b1b1b]";
const DIVIDER = "border-t border-[#ececec]";

/** Order Details modal body, laid out to the design. */
export function OrderDetails({ order, closeHref }: { order: OrderDetail; closeHref: string }) {
  const units = order.items.reduce((n, i) => n + i.quantity, 0);
  const payment = PAYMENT[order.paymentMethod];

  return (
    <div className="bg-surface px-6 pb-10 pt-10 sm:px-[50px]">
      {/* Status + date */}
      <div className="flex items-start justify-between gap-6 pb-6">
        <div>
          <p className={LABEL}>Order Status</p>
          <div className="mt-3">
            <OrderStatusControl orderId={order.id} status={order.status} unitCount={units} />
          </div>
        </div>
        <div className="text-right">
          <p className={LABEL}>Order Date</p>
          <p className={VALUE}>{formatOrderDate(order.createdAt)}</p>
        </div>
      </div>

      {/* Customer */}
      <section className={`${DIVIDER} py-6`}>
        <h3 className="text-[14px] font-normal text-[#1b1b1b]">Customer Information</h3>
        <div className="mt-6 grid gap-x-8 gap-y-8 sm:grid-cols-2">
          <div>
            <p className={LABEL}>Name</p>
            <p className={VALUE}>
              {order.firstName} {order.lastName}
            </p>
          </div>
          <div className="sm:text-right">
            <p className={LABEL}>Email Address</p>
            <p className={`${VALUE} break-all`}>{order.email}</p>
          </div>
          <div>
            <p className={LABEL}>Phone Number</p>
            <p className={VALUE}>{order.phone}</p>
          </div>
          <div className="sm:text-right">
            <p className={LABEL}>Delivery Address</p>
            <p className={VALUE}>{order.address}</p>
            <p className="mt-2 text-[14px] text-[#1b1b1b]">
              {order.city}, {order.state}
            </p>
          </div>
        </div>
      </section>

      {/* Payment */}
      <section className={`${DIVIDER} py-6`}>
        <p className={LABEL}>Payment Method</p>
        <p className="mt-2 text-[14px] text-[#1b1b1b]">{payment.label}</p>
        <p className="mt-1 text-[10px] text-[#52525b]">{payment.note}</p>
      </section>

      {/* Note */}
      <section className={`${DIVIDER} py-6`}>
        <p className={LABEL}>Customer Note</p>
        <div className="mt-4 min-h-[120px] whitespace-pre-wrap rounded-2xl bg-white px-3 py-3 text-[12px] leading-5">
          {order.customerNote ? (
            <span className="text-[#1b1b1b]">{order.customerNote}</span>
          ) : (
            <span className="text-[#b4b4bb]">The customer didn’t leave a note.</span>
          )}
        </div>
      </section>

      {/* Items */}
      <section className={`${DIVIDER} pt-6`}>
        <p className={LABEL}>Items ({units})</p>
        <ul className="mt-4 space-y-3">
          {order.items.map((item) => (
            <li
              key={item.id}
              className="flex items-center gap-4 rounded-xl bg-white px-4 py-4 sm:py-5"
            >
              {item.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.image}
                  alt=""
                  className="size-[50px] shrink-0 rounded-md bg-surface object-cover"
                />
              ) : (
                <span aria-hidden="true" className="size-[50px] shrink-0 rounded-md bg-blush" />
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] text-[#1b1b1b]">{item.name}</span>
                <span className="mt-1 block text-[12px] text-[#1b1b1b]">Qty: {item.quantity}</span>
              </span>
              <span className="whitespace-nowrap text-right">
                <span className="block text-[14px] text-[#1b1b1b]">
                  {ngn(item.quantity * item.priceEach)}
                </span>
                <span className="mt-2 block text-[10px] text-[#1b1b1b]">
                  {ngn(item.priceEach)} each
                </span>
              </span>
            </li>
          ))}
        </ul>

        <dl className="mt-6 rounded-xl bg-white px-5 py-6 text-[11px] text-[#1b1b1b]">
          <div className="flex justify-between">
            <dt>Sub Total</dt>
            <dd>{naira(order.subtotal)}</dd>
          </div>
          <div className="mt-2 flex justify-between">
            <dt>Shipping fee</dt>
            <dd>{naira(order.shippingFee)}</dd>
          </div>
          <div className="mt-2 flex justify-between">
            <dt>Discount</dt>
            <dd>{naira(order.discount)}</dd>
          </div>
          <div className="mt-6 flex justify-between border-t border-[#ececec] pt-6 text-[12px]">
            <dt>Total</dt>
            <dd>{naira(order.total)}</dd>
          </div>
        </dl>
      </section>

      {/* Actions */}
      <div className="mt-10 flex justify-end gap-4">
        <Link
          href={closeHref}
          replace
          scroll={false}
          className="inline-flex h-9 items-center rounded-lg bg-white px-6 text-[13px] text-[#1b1b1b] hover:bg-[#f0f0f0] focus-visible:outline-2 focus-visible:outline-magenta-deep"
        >
          Close
        </Link>
        <a
          href={`/orders/${order.id}/invoice?print=1`}
          target="_blank"
          rel="noopener"
          className="inline-flex h-9 items-center rounded-lg bg-magenta-deep px-5 text-[13px] text-white hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-magenta-deep"
        >
          Export Invoice
        </a>
      </div>
    </div>
  );
}
