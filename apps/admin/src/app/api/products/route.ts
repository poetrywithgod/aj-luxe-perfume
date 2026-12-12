import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { parseProductInput } from "@/lib/product-validation";
import { createProduct } from "@/lib/products";

export async function POST(request: Request) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = parseProductInput(body, "create");
  if (!parsed.ok) {
    return NextResponse.json(
      { error: "Please fix the highlighted fields.", fieldErrors: parsed.errors },
      { status: 400 },
    );
  }

  try {
    const product = await createProduct(parsed.data);
    return NextResponse.json(product, { status: 201 });
  } catch (error) {
    console.error("Create product failed", error);
    return NextResponse.json({ error: "Could not save the product. Try again." }, { status: 500 });
  }
}
