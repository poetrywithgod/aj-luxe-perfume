import Link from "next/link";
import { timeAgo, type InboxItem } from "@/lib/inbox";

export function ConversationList({
  total,
  items,
  activeId,
}: {
  total: number;
  items: InboxItem[];
  activeId: string | null;
}) {
  // On small screens the list and the open thread take turns; from lg up
  // they sit side by side.
  return (
    <aside
      aria-label="Conversations"
      className={`${activeId ? "hidden lg:flex" : "flex"} min-h-0 w-full shrink-0 flex-col bg-surface lg:w-[377px]`}
    >
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-8 pt-10 sm:pl-8 sm:pr-3">
        <p className="text-[15px] leading-6 text-[#111]">
          View and respond to customer messages.
        </p>
        <h2 className="mb-5 mt-9 text-[14px] font-bold text-[#111]">Inbox ({total})</h2>

        {items.length === 0 ? (
          <p className="rounded-xl bg-white px-5 py-8 text-center text-[13px] text-[#71717a]">
            No conversations yet.
          </p>
        ) : (
          <ul className="flex flex-col gap-4">
            {items.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/inbox/${c.id}`}
                  aria-current={c.id === activeId ? "page" : undefined}
                  className={`block rounded-xl bg-white px-[14px] py-4 transition-shadow hover:shadow-[0_2px_10px_rgba(0,0,0,0.06)] ${
                    c.id === activeId ? "ring-2 ring-[#e3c4ea]" : ""
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="min-w-0 truncate text-[14px] font-bold leading-5 text-[#111]">
                      {c.name}
                    </p>
                    <p className="shrink-0 text-[11px] text-[#71717a]">{timeAgo(c.updatedAt)}</p>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-3">
                    <p
                      className={`min-w-0 truncate text-[13px] leading-5 ${
                        c.unread > 0 ? "text-[#111]" : "text-[#52525b]"
                      }`}
                    >
                      {c.fromAdmin ? "You: " : ""}
                      {c.preview}
                    </p>
                    {c.unread > 0 && (
                      <span
                        aria-label={`${c.unread} unread`}
                        className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[#e91ee9] text-[11px] font-medium leading-none text-white"
                      >
                        {c.unread > 9 ? "9+" : c.unread}
                      </span>
                    )}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}
