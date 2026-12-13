import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { isOrderStatus } from "@/lib/order-types";
import { updateOrderStatus } from "@/lib/orders";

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
  if (!isOrderStatus(status)) {
    return NextResponse.json({ error: "Unknown order status" }, { status: 400 });
  }

  try {
    const result = await updateOrderStatus(id, status);
    if (result.ok) {
      return NextResponse.json({ status: result.status, restocked: result.restocked });
    }
    if (result.reason === "not_found") {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    if (result.reason === "changed") {
      return NextResponse.json(
        { error: "This order was just updated by someone else. Reload and try again." },
        { status: 409 },
      );
    }
    return NextResponse.json(
      { error: "That status change isn't allowed for this order." },
      { status: 409 },
    );
  } catch (error) {
    console.error("Update order status failed", error);
    return NextResponse.json({ error: "Could not update the order. Try again." }, { status: 500 });
  }
}
