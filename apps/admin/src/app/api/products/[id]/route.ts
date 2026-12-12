import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { parseProductInput } from "@/lib/product-validation";
import { deleteProduct, updateProduct } from "@/lib/products";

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

  const parsed = parseProductInput(body, "edit");
  if (!parsed.ok) {
    return NextResponse.json(
      { error: "Please fix the highlighted fields.", fieldErrors: parsed.errors },
      { status: 400 },
    );
  }

  try {
    const found = await updateProduct(id, parsed.data);
    if (!found) return NextResponse.json({ error: "Product not found" }, { status: 404 });
    return NextResponse.json({ id });
  } catch (error) {
    console.error("Update product failed", error);
    return NextResponse.json({ error: "Could not save the product. Try again." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: Ctx) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }
  const { id } = await params;

  try {
    const result = await deleteProduct(id);
    if (result.ok) return NextResponse.json({ id });
    if (result.reason === "not_found") {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    return NextResponse.json(
      {
        error: `This product is on ${result.orderCount} order${result.orderCount === 1 ? "" : "s"}, so it can't be deleted without breaking order history. Set its stock to 0 instead.`,
      },
      { status: 409 },
    );
  } catch (error) {
    console.error("Delete product failed", error);
    return NextResponse.json({ error: "Could not delete the product. Try again." }, { status: 500 });
  }
}
