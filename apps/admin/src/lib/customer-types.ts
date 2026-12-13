export const CUSTOMERS_PAGE_SIZE = 8;

export type CustomerStatusValue = "ACTIVE" | "VIP" | "INACTIVE" | "BLOCKED";

/** The statuses an admin can set by hand (Inactive is worked out, never stored by the app). */
export type SettableCustomerStatus = "ACTIVE" | "VIP" | "BLOCKED";

export function isSettableCustomerStatus(value: unknown): value is SettableCustomerStatus {
  return value === "ACTIVE" || value === "VIP" || value === "BLOCKED";
}

export const CUSTOMER_STATUS_LABELS: Record<CustomerStatusValue, string> = {
  ACTIVE: "Active",
  VIP: "VIP",
  INACTIVE: "Inactive",
  BLOCKED: "Blocked",
};

/** 7 -> "#CU-007" */
export function customerCode(customerNumber: number): string {
  return `#CU-${String(customerNumber).padStart(3, "0")}`;
}

export type CustomerRow = {
  id: string;
  customerNumber: number;
  name: string;
  email: string;
  /** Average value of the customer's orders (cancelled ones excluded). */
  avgOrderValue: number;
  joinedAt: string;
  totalSpent: number;
  /** What the badge shows: VIP / Blocked as set by an admin, otherwise Active or Inactive. */
  status: CustomerStatusValue;
};

export type CustomersPageData = {
  rows: CustomerRow[];
  total: number;
  page: number;
  pageCount: number;
  query: string;
};

export type CustomerStats = {
  /** Everyone with an account. */
  totalCustomers: number;
  /** Sign-ups in the last 30 days vs the 30 before, or null with nothing to compare. */
  signupChangePct: number | null;
  vipCustomers: number;
  /** Signed up in the last 30 days. */
  newCustomers: number;
};

export type CustomerProfile = {
  id: string;
  customerNumber: number;
  name: string;
  email: string;
  joinedAt: string;
  status: CustomerStatusValue;
  orderCount: number;
  totalSpent: number;
  avgOrderValue: number;
};
