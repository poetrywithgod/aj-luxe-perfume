import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { findOrCreateConversation } from "@/lib/customers";

type Ctx = { params: Promise<{ id: string }> };

/**
 * "Send Message" in the customer actions menu: jump to this customer's thread in
 * the Inbox, starting an empty one first if they've never written in.
 */
export async function GET(request: Request, { params }: Ctx) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  const { id } = await params;

  try {
    const conversationId = await findOrCreateConversation(id);
    if (!conversationId) return NextResponse.redirect(new URL("/customers", request.url));
    return NextResponse.redirect(new URL(`/inbox/${conversationId}`, request.url));
  } catch (error) {
    console.error("Open customer conversation failed", error);
    return NextResponse.redirect(new URL("/customers", request.url));
  }
}
