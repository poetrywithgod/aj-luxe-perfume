import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

// Thin wrapper over the few Paystack endpoints checkout needs. Card details
// never touch this site: the customer pays on Paystack's hosted page, and we
// only ever hear back about the result.

const DEFAULT_BASE_URL = "https://api.paystack.co";
const REQUEST_TIMEOUT_MS = 15_000;

export class PaystackError extends Error {}

function secretKey(): string {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) {
    throw new PaystackError("PAYSTACK_SECRET_KEY is not set");
  }
  return key;
}

// Overridable so tests can point at a fake Paystack. Unset in production.
function baseUrl(): string {
  return (process.env.PAYSTACK_BASE_URL || DEFAULT_BASE_URL).replace(/\/$/, "");
}

/** Paystack amounts are integers in the smallest unit: ₦1,250.50 -> 125050 kobo. */
export function toKobo(naira: number): number {
  return Math.round(naira * 100);
}

export type PaystackTransaction = {
  reference: string;
  status: string;
  /** Kobo. */
  amount: number;
  currency: string;
  orderId: string | null;
};

/** Pulls the fields we rely on out of a Paystack transaction object. */
export function parseTransaction(data: unknown): PaystackTransaction | null {
  if (!data || typeof data !== "object") return null;
  const d = data as Record<string, unknown>;
  if (
    typeof d.reference !== "string" ||
    typeof d.status !== "string" ||
    typeof d.amount !== "number" ||
    typeof d.currency !== "string"
  ) {
    return null;
  }
  // `metadata` comes back as an object when we set it, but as "" when absent.
  const metadata =
    d.metadata && typeof d.metadata === "object"
      ? (d.metadata as Record<string, unknown>)
      : {};
  return {
    reference: d.reference,
    status: d.status,
    amount: d.amount,
    currency: d.currency,
    orderId: typeof metadata.orderId === "string" ? metadata.orderId : null,
  };
}

async function paystackRequest(path: string, init?: RequestInit): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(`${baseUrl()}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${secretKey()}`,
        "Content-Type": "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    if (error instanceof PaystackError) throw error;
    throw new PaystackError("Could not reach Paystack");
  }

  let json: { status?: boolean; message?: string; data?: unknown } | null = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }
  if (!res.ok || !json?.status) {
    throw new PaystackError(json?.message ?? `Paystack responded with ${res.status}`);
  }
  return json.data;
}

export async function initializeTransaction(input: {
  email: string;
  amountKobo: number;
  reference: string;
  callbackUrl: string;
  channels: string[];
  orderId: string;
  orderNumber: string;
}): Promise<{ authorizationUrl: string }> {
  const data = (await paystackRequest("/transaction/initialize", {
    method: "POST",
    body: JSON.stringify({
      email: input.email,
      amount: input.amountKobo,
      currency: "NGN",
      reference: input.reference,
      callback_url: input.callbackUrl,
      channels: input.channels,
      metadata: {
        orderId: input.orderId,
        orderNumber: input.orderNumber,
        custom_fields: [
          { display_name: "Order", variable_name: "order_number", value: input.orderNumber },
        ],
      },
    }),
  })) as { authorization_url?: unknown } | null;

  if (!data || typeof data.authorization_url !== "string") {
    throw new PaystackError("Paystack didn't return a payment link");
  }
  return { authorizationUrl: data.authorization_url };
}

export async function verifyTransaction(reference: string): Promise<PaystackTransaction> {
  const data = await paystackRequest(
    `/transaction/verify/${encodeURIComponent(reference)}`,
  );
  const tx = parseTransaction(data);
  if (!tx) throw new PaystackError("Unexpected response from Paystack");
  return tx;
}

/** Webhook authenticity: HMAC-SHA512 of the raw body, keyed with the secret key. */
export function isValidSignature(rawBody: string, signature: string): boolean {
  const expected = createHmac("sha512", secretKey()).update(rawBody).digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}
