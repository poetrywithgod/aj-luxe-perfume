import { getInboxList } from "@/lib/inbox";
import { ConversationList } from "@/components/inbox/ConversationList";
import { InboxAutoRefresh } from "@/components/inbox/InboxAutoRefresh";

export const metadata = { title: "Inbox" };

export default async function InboxPage() {
  const { total, items } = await getInboxList();

  return (
    <div className="flex h-full min-h-0">
      <ConversationList total={total} items={items} activeId={null} />
      <section className="hidden min-w-0 flex-1 items-center justify-center border-l border-black/[0.05] bg-white lg:flex">
        <p className="text-[14px] text-[#71717a]">
          {total === 0 ? "Customer messages will appear here." : "Select a conversation to read and reply."}
        </p>
      </section>
      <InboxAutoRefresh />
    </div>
  );
}
