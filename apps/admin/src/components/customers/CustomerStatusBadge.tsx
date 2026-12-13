import { CUSTOMER_STATUS_LABELS, type CustomerStatusValue } from "@/lib/customer-types";

const STYLES: Record<CustomerStatusValue, string> = {
  ACTIVE: "bg-[#e3f5e8] text-[#1a7a38]",
  VIP: "bg-[#fdf0c4] text-[#c2620f]",
  INACTIVE: "bg-[#eef0f3] text-[#71717a]",
  BLOCKED: "bg-[#fde8e8] text-negative",
};

export function CustomerStatusBadge({ status }: { status: CustomerStatusValue }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-4 py-1.5 text-[11px] font-medium ${STYLES[status]}`}
    >
      {CUSTOMER_STATUS_LABELS[status]}
    </span>
  );
}
