import type { OrderStatusValue } from "@/lib/dashboard-types";

const STATUS: Record<OrderStatusValue, { label: string; className: string }> = {
  PENDING: { label: "Pending", className: "bg-[#fff0e3] text-[#c2620f]" },
  PREPARING: { label: "Preparing", className: "bg-blush text-magenta-deep" },
  SHIPPED: { label: "Shipped", className: "bg-[#e3f0fd] text-[#0a6bd6]" },
  DELIVERED: { label: "Delivered", className: "bg-[#e3f5e8] text-[#1a7a38]" },
  CANCELLED: { label: "Cancelled", className: "bg-[#fde8e8] text-negative" },
  AWAITING_PAYMENT: { label: "Awaiting Payment", className: "bg-[#fdf0c4] text-[#8a6100]" },
};

export function OrderStatusBadge({ status }: { status: OrderStatusValue }) {
  const { label, className } = STATUS[status];
  return (
    <span
      className={`inline-flex items-center rounded-full px-4 py-1.5 text-[11px] font-medium ${className}`}
    >
      {label}
    </span>
  );
}
