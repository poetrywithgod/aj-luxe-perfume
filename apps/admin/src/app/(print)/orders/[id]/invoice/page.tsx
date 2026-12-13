import { notFound } from "next/navigation";
import { PrintControls } from "@/components/orders/PrintControls";
import { requireAdmin } from "@/lib/auth";
import { ORDER_STATUS_LABELS, type PaymentMethodValue } from "@/lib/order-types";
import { getOrderDetail } from "@/lib/orders";

export const metadata = { title: "Invoice", robots: { index: false, follow: false } };

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

const NAIRA = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 0 });
const naira = (n: number) => `₦${NAIRA.format(Math.round(n))}`;

const DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Africa/Lagos",
});

const PAYMENT: Record<PaymentMethodValue, string> = {
  CARD: "Card payment",
  BANK_TRANSFER: "Bank transfer",
  PAY_ON_DELIVERY: "Pay on delivery",
};

export default async function InvoicePage({ params, searchParams }: Props) {
  await requireAdmin();
  const { id } = await params;
  const sp = await searchParams;
  const order = await getOrderDetail(id);
  if (!order) notFound();

  return (
    <main className="min-h-screen bg-white px-6 py-10 text-[#1b1b1b] print:p-0">
      <div className="mx-auto max-w-[760px]">
        <PrintControls autoPrint={sp.print === "1"} />

        <header className="flex items-start justify-between gap-6 border-b border-[#e4e4e7] pb-6">
          <div>
            <h1 className="text-[26px] font-semibold tracking-wide text-aubergine">AJ Luxe Perfume</h1>
            <p className="mt-1 text-[12px] text-[#52525b]">Port Harcourt, Rivers State, Nigeria</p>
            <p className="text-[12px] text-[#52525b]">hello@ajluxeperfume.com · +234 907 054 8182</p>
          </div>
          <div className="text-right">
            <p className="text-[22px] font-semibold uppercase tracking-widest">Invoice</p>
            <p className="mt-1 font-mono text-[13px]">#{order.orderNumber}</p>
            <p className="mt-1 text-[12px] text-[#52525b]">{DATE.format(new Date(order.createdAt))}</p>
          </div>
        </header>

        <section className="mt-6 grid gap-6 sm:grid-cols-2">
          <div>
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#71717a]">Bill to</h2>
            <p className="mt-2 text-[14px] font-medium">
              {order.firstName} {order.lastName}
            </p>
            <p className="text-[13px]">{order.email}</p>
            <p className="text-[13px]">{order.phone}</p>
          </div>
          <div className="sm:text-right">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#71717a]">Deliver to</h2>
            <p className="mt-2 text-[13px]">{order.address}</p>
            <p className="text-[13px]">
              {order.city}, {order.state}
            </p>
          </div>
        </section>

        <section className="mt-6 flex gap-10 text-[13px]">
          <p>
            <span className="text-[#71717a]">Payment: </span>
            {PAYMENT[order.paymentMethod]}
          </p>
          <p>
            <span className="text-[#71717a]">Order status: </span>
            {ORDER_STATUS_LABELS[order.status]}
          </p>
        </section>

        <table className="mt-8 w-full border-collapse text-[13px]">
          <thead>
            <tr className="border-b border-[#1b1b1b] text-left text-[11px] uppercase tracking-wider">
              <th className="py-2 font-semibold">Item</th>
              <th className="py-2 text-right font-semibold">Qty</th>
              <th className="py-2 text-right font-semibold">Unit price</th>
              <th className="py-2 text-right font-semibold">Amount</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.id} className="border-b border-[#e4e4e7]">
                <td className="py-3 pr-4">{item.name}</td>
                <td className="py-3 text-right">{item.quantity}</td>
                <td className="py-3 text-right">{naira(item.priceEach)}</td>
                <td className="py-3 text-right">{naira(item.quantity * item.priceEach)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className="ml-auto mt-6 w-full max-w-[280px] space-y-2 text-[13px]">
          <div className="flex justify-between">
            <dt>Subtotal</dt>
            <dd>{naira(order.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>Shipping</dt>
            <dd>{naira(order.shippingFee)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>Discount</dt>
            <dd>{order.discount > 0 ? `-${naira(order.discount)}` : naira(0)}</dd>
          </div>
          <div className="flex justify-between border-t border-[#1b1b1b] pt-3 text-[16px] font-semibold">
            <dt>Total</dt>
            <dd>{naira(order.total)}</dd>
          </div>
        </dl>

        <p className="mt-14 text-center text-[12px] text-[#71717a]">
          Thank you for shopping with AJ Luxe Perfume.
        </p>
      </div>
    </main>
  );
}
