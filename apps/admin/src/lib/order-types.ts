import type { OrderStatusValue } from "./dashboard-types";

export const ORDERS_PAGE_SIZE = 8;

export type OrderRow = {
  id: string;
  orderNumber: string;
  customerName: string;
  email: string;
  total: number;
  createdAt: string;
  /** Total units across the order's line items. */
  itemCount: number;
  status: OrderStatusValue;
};

export type OrdersPageData = {
  rows: OrderRow[];
  total: number;
  page: number;
  pageCount: number;
  query: string;
};

export type OrderStats = {
  /** Non-cancelled orders in the last 30 days. */
  totalOrders: number;
  /** Change vs the 30 days before that, or null when there's nothing to compare. */
  totalOrdersChangePct: number | null;
  /** Orders from the last 30 days that have been shipped or delivered. */
  totalShipped: number;
  /** Orders still waiting to ship (pending or being prepared), any age. */
  pendingOrders: number;
};

export type PaymentMethodValue = "CARD" | "BANK_TRANSFER" | "PAY_ON_DELIVERY";

export type OrderDetail = {
  id: string;
  orderNumber: string;
  status: OrderStatusValue;
  paymentMethod: PaymentMethodValue;
  createdAt: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  customerNote: string | null;
  subtotal: number;
  shippingFee: number;
  discount: number;
  total: number;
  items: { id: string; name: string; image: string | null; quantity: number; priceEach: number }[];
};

export const ORDER_STATUS_LABELS: Record<OrderStatusValue, string> = {
  PENDING: "Pending",
  PREPARING: "Preparing",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  AWAITING_PAYMENT: "Awaiting Payment",
};

// What an admin can set an order to. Awaiting Payment isn't one of them: only
// Paystack confirming the payment moves an order out of it (or cancelling it).
const ALL_STATUSES: OrderStatusValue[] = ["PENDING", "PREPARING", "SHIPPED", "DELIVERED", "CANCELLED"];

export function isOrderStatus(value: unknown): value is OrderStatusValue {
  return typeof value === "string" && (ALL_STATUSES as string[]).includes(value);
}

/**
 * Which statuses an order may move to from `current`. Cancelled is final (the
 * stock has already gone back on the shelf), and a delivered order can't be
 * cancelled; everything else can be corrected in either direction. An order
 * still awaiting payment can only be cancelled — nothing should be prepared or
 * shipped until the money is in.
 */
export function allowedStatusChanges(current: OrderStatusValue): OrderStatusValue[] {
  if (current === "CANCELLED") return [];
  if (current === "AWAITING_PAYMENT") return ["CANCELLED"];
  return ALL_STATUSES.filter((s) => s !== current && !(current === "DELIVERED" && s === "CANCELLED"));
}
