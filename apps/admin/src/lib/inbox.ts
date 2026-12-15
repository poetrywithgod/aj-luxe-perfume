import { prisma, withDbRetry } from "db";
import type { CustomerStatusValue } from "@/lib/customer-types";

export const INBOX_LIST_LIMIT = 100;

export type InboxItem = {
  id: string;
  name: string;
  isGuest: boolean;
  preview: string;
  fromAdmin: boolean;
  updatedAt: string;
  unread: number;
};

export type InboxList = { total: number; items: InboxItem[] };

/** "just now", "5m ago", "2h ago", "3d ago", then "12 Dec". */
export function timeAgo(value: Date | string, nowMs: number = Date.now()): string {
  const then = new Date(value).getTime();
  const seconds = Math.max(0, Math.floor((nowMs - then) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(then).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "Africa/Lagos",
  });
}

export function customerLabel(
  isGuest: boolean,
  status: CustomerStatusValue | null,
): string {
  if (isGuest) return "Guest";
  if (status === "VIP") return "VIP Customer";
  if (status === "BLOCKED") return "Blocked";
  return "Customer";
}

export async function getInboxList(): Promise<InboxList> {
  const [total, conversations, unreadRows] = await Promise.all([
    withDbRetry(() => prisma.conversation.count()),
    withDbRetry(() =>
      prisma.conversation.findMany({
        orderBy: { updatedAt: "desc" },
        take: INBOX_LIST_LIMIT,
        include: {
          customer: { select: { firstName: true, lastName: true } },
          messages: { orderBy: { createdAt: "desc" }, take: 1 },
        },
      }),
    ),
    // Unread = customer messages newer than the admin's last visit. The
    // cut-off is per conversation, which Prisma's groupBy can't express.
    withDbRetry(() =>
      prisma.$queryRaw<{ conversationId: string; unread: number }[]>`
        SELECT m."conversationId" AS "conversationId", COUNT(*)::int AS "unread"
        FROM "messages" m
        JOIN "conversations" c ON c."id" = m."conversationId"
        WHERE m."senderAdminId" IS NULL
          AND (c."adminLastReadAt" IS NULL OR m."createdAt" > c."adminLastReadAt")
        GROUP BY m."conversationId"
      `,
    ),
  ]);

  const unreadById = new Map(unreadRows.map((r) => [r.conversationId, Number(r.unread)]));

  const items: InboxItem[] = conversations.map((c) => {
    const last = c.messages[0];
    return {
      id: c.id,
      name: c.customer
        ? `${c.customer.firstName} ${c.customer.lastName}`
        : (c.guestName ?? "Guest"),
      isGuest: !c.customer,
      preview: last?.body ?? "No messages yet.",
      fromAdmin: Boolean(last?.senderAdminId),
      updatedAt: (last?.createdAt ?? c.updatedAt).toISOString(),
      unread: unreadById.get(c.id) ?? 0,
    };
  });

  return { total, items };
}
