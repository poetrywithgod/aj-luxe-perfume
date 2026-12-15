import { NextResponse } from "next/server";
import { prisma, withDbRetry } from "db";
import { getCurrentAdmin } from "@/lib/auth";

// Marks a conversation as read: customer messages up to now stop counting
// as unread in the Inbox list.
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }
  const { id } = await params;

  // updateMany so a missing id is a quiet no-op rather than a thrown error,
  // and so it doesn't bump Conversation.updatedAt (@updatedAt) — reading a
  // thread shouldn't reorder the list.
  const result = await withDbRetry(() =>
    prisma.$executeRaw`
      UPDATE "conversations" SET "adminLastReadAt" = NOW() WHERE "id" = ${id}
    `,
  );

  if (result === 0) {
    return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
