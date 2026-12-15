import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma, withDbRetry } from "db";
import { getCurrentAdmin } from "@/lib/auth";
import { customerLabel, getInboxList } from "@/lib/inbox";
import { ConversationList } from "@/components/inbox/ConversationList";
import { ConversationThread } from "@/components/inbox/ConversationThread";
import { InboxAutoRefresh } from "@/components/inbox/InboxAutoRefresh";

export const metadata = { title: "Inbox" };

export default async function ConversationPage({
  params,
}: {
  params: Promise<{ conversationId: string }>;
}) {
  const { conversationId } = await params;
  const admin = await getCurrentAdmin();
  if (!admin) notFound(); // layout already guards this; just for TS narrowing

  const [conversation, list] = await Promise.all([
    withDbRetry(() =>
      prisma.conversation.findUnique({
        where: { id: conversationId },
        include: {
          customer: {
            select: { firstName: true, lastName: true, email: true, status: true },
          },
          messages: {
            orderBy: { createdAt: "asc" },
            include: { senderAdmin: { select: { name: true } } },
          },
        },
      }),
    ),
    getInboxList(),
  ]);

  if (!conversation) notFound();

  const isGuest = !conversation.customer;
  const displayName = conversation.customer
    ? `${conversation.customer.firstName} ${conversation.customer.lastName}`
    : (conversation.guestName ?? "Guest");
  const displayEmail = conversation.customer?.email ?? conversation.guestEmail;
  const label = customerLabel(isGuest, conversation.customer?.status ?? null);
  const initialUnread = list.items.find((i) => i.id === conversation.id)?.unread ?? 0;

  return (
    <div className="flex h-full min-h-0">
      <ConversationList total={list.total} items={list.items} activeId={conversation.id} />

      <section className="flex min-h-0 min-w-0 flex-1 flex-col border-l border-black/[0.05] bg-white">
        <header className="flex shrink-0 items-center gap-3 border-b border-black/[0.05] px-4 py-5 sm:px-[17px]">
          <Link
            href="/inbox"
            aria-label="Back to inbox"
            className="flex size-9 items-center justify-center rounded-lg text-charcoal hover:bg-black/5 lg:hidden"
          >
            <ArrowLeft size={20} strokeWidth={1.75} />
          </Link>
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#d9d9d9] text-[13px] font-medium text-[#111]"
          >
            {(displayName.trim()[0] ?? "?").toUpperCase()}
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-[14px] font-bold leading-5 text-[#111]">{displayName}</h2>
            <p className="truncate text-[11px] leading-4 text-[#52525b]">
              {displayEmail && <>{displayEmail}</>}
              {displayEmail && <span aria-hidden="true"> • </span>}
              {label}
            </p>
          </div>
        </header>

        {isGuest && (
          <p className="shrink-0 border-b border-gold/30 bg-gold/10 px-4 py-2 text-[12px] text-charcoal-soft sm:px-[17px]">
            Sent from the Contact page — they have no account, so a reply here won&apos;t reach
            them. Follow up at the email above.
          </p>
        )}

        <ConversationThread
          key={conversation.id}
          conversationId={conversation.id}
          customerName={displayName}
          adminName={admin.name}
          initialUnread={initialUnread}
          initialMessages={conversation.messages.map((m) => ({
            id: m.id,
            body: m.body,
            createdAt: m.createdAt.toISOString(),
            fromAdmin: Boolean(m.senderAdminId),
            senderName: m.senderAdmin?.name ?? null,
          }))}
        />
      </section>
      <InboxAutoRefresh />
    </div>
  );
}
