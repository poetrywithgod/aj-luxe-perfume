import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { isSettableCustomerStatus } from "@/lib/customer-types";
import { setCustomerStatus } from "@/lib/customers";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Ctx) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }
  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  const status = (body as { status?: unknown } | null)?.status;
  if (!isSettableCustomerStatus(status)) {
    return NextResponse.json({ error: "Unknown customer status" }, { status: 400 });
  }

  try {
    const found = await setCustomerStatus(id, status);
    if (!found) return NextResponse.json({ error: "Customer not found" }, { status: 404 });
    return NextResponse.json({ status });
  } catch (error) {
    console.error("Update customer status failed", error);
    return NextResponse.json({ error: "Could not update the customer. Try again." }, { status: 500 });
  }
}
