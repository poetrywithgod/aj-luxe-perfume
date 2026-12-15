"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Paperclip, Send, Smile, Type } from "lucide-react";

export type ThreadMessage = {
  id: string;
  body: string;
  createdAt: string;
  fromAdmin: boolean;
  senderName: string | null;
};

const POLL_INTERVAL_MS = 5000;

const EMOJIS = [
  "😊", "😀", "😂", "🥰", "😍", "😉", "🙏", "👍",
  "👌", "🙌", "🎉", "🔥", "✨", "💜", "💐", "❤️",
  "🌸", "🛍️", "📦", "🚚", "⏰", "✅", "🙂", "😅",
];

function initialOf(name: string): string {
  return (name.trim()[0] ?? "?").toUpperCase();
}

function fullTime(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Africa/Lagos",
  });
}

function Avatar({ letter, admin }: { letter: string; admin: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`flex size-10 shrink-0 items-center justify-center rounded-full text-[13px] font-medium ${
        admin ? "bg-blush text-magenta-deep" : "bg-[#b887ba] text-white"
      }`}
    >
      {letter}
    </span>
  );
}

export function ConversationThread({
  conversationId,
  initialMessages,
  customerName,
  adminName,
  initialUnread,
}: {
  conversationId: string;
  initialMessages: ThreadMessage[];
  customerName: string;
  adminName: string;
  initialUnread: number;
}) {
  const router = useRouter();
  const [messages, setMessages] = useState(initialMessages);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const emojiRef = useRef<HTMLDivElement>(null);
  const markedRef = useRef<string | null>(null);

  // Simple polling rather than a live Supabase Realtime subscription —
  // gets new messages onto the screen within a few seconds without the
  // extra realtime-channel wiring.
  useEffect(() => {
    const interval = setInterval(async () => {
      const res = await fetch(`/api/conversations/${conversationId}/messages`);
      if (!res.ok) return;
      const data = await res.json();
      setMessages(data.messages);
    }, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [conversationId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  // Opening the thread (and any customer message that lands while it is
  // open) counts as read — tell the server, then refresh the list's badge.
  const lastCustomerId = [...messages].reverse().find((m) => !m.fromAdmin)?.id ?? "none";
  useEffect(() => {
    if (markedRef.current === lastCustomerId) return;
    const firstRun = markedRef.current === null;
    markedRef.current = lastCustomerId;
    if (firstRun && initialUnread === 0) return;
    fetch(`/api/conversations/${conversationId}/read`, { method: "POST" })
      .then((res) => {
        if (res.ok) router.refresh();
      })
      .catch(() => {});
  }, [lastCustomerId, initialUnread, conversationId, router]);

  useEffect(() => {
    if (!emojiOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!emojiRef.current?.contains(e.target as Node)) setEmojiOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setEmojiOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [emojiOpen]);

  function resize() {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }

  function insertEmoji(emoji: string) {
    const el = textareaRef.current;
    const start = el?.selectionStart ?? draft.length;
    const end = el?.selectionEnd ?? draft.length;
    setDraft(draft.slice(0, start) + emoji + draft.slice(end));
    setEmojiOpen(false);
    requestAnimationFrame(() => {
      el?.focus();
      const pos = start + emoji.length;
      el?.setSelectionRange(pos, pos);
      resize();
    });
  }

  async function send() {
    const body = draft.trim();
    if (!body || sending) return;

    setSending(true);
    setFailed(false);
    setDraft("");
    requestAnimationFrame(resize);
    const res = await fetch(`/api/conversations/${conversationId}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body }),
    }).catch(() => null);
    setSending(false);

    if (res?.ok) {
      const message = await res.json();
      setMessages((m) => (m.some((x) => x.id === message.id) ? m : [...m, message]));
    } else {
      setDraft(body); // put it back so the reply isn't lost
      setFailed(true);
      requestAnimationFrame(resize);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void send();
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void send();
    }
  }

  const customerLetter = initialOf(customerName);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 overflow-y-auto px-4 py-8 sm:px-[17px]">
        {messages.length === 0 ? (
          <p className="py-10 text-center text-[13px] text-[#71717a]">No messages yet.</p>
        ) : (
          <div className="flex flex-col gap-7">
            {messages.map((m) =>
              m.fromAdmin ? (
                <div key={m.id} className="flex items-start justify-end gap-3 sm:gap-4">
                  <div
                    title={`${m.senderName ?? "Admin"} · ${fullTime(m.createdAt)}`}
                    className="max-w-[75%] rounded-xl bg-blush px-4 py-3 text-[13px] leading-5 text-[#111] sm:max-w-[420px]"
                  >
                    <p className="whitespace-pre-wrap break-words">{m.body}</p>
                  </div>
                  <Avatar letter={initialOf(m.senderName ?? adminName)} admin />
                </div>
              ) : (
                <div key={m.id} className="flex items-start gap-3 sm:gap-4">
                  <Avatar letter={customerLetter} admin={false} />
                  <div
                    title={`${customerName} · ${fullTime(m.createdAt)}`}
                    className="max-w-[75%] rounded-xl bg-[#b887ba] px-4 py-3 text-[13px] leading-5 text-white sm:max-w-[420px]"
                  >
                    <p className="whitespace-pre-wrap break-words">{m.body}</p>
                  </div>
                </div>
              ),
            )}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSubmit} className="shrink-0 px-4 pb-4 sm:px-[10px]">
        {failed && (
          <p role="alert" className="mb-2 text-[12px] text-negative">
            Couldn&apos;t send that message. Please try again.
          </p>
        )}
        <div className="relative rounded-lg border border-[#e4e4e7] bg-white px-4 pb-3 pt-3 focus-within:border-[#c9aedb]">
          <div className="flex items-start gap-3">
            <textarea
              ref={textareaRef}
              value={draft}
              rows={2}
              onChange={(e) => {
                setDraft(e.target.value);
                resize();
              }}
              onKeyDown={handleKeyDown}
              placeholder="Type a reply…"
              aria-label="Reply"
              className="min-h-[44px] flex-1 resize-none bg-transparent text-[13px] leading-5 text-[#111] outline-none placeholder:text-[#a1a1aa]"
            />
            <button
              type="submit"
              disabled={sending || !draft.trim()}
              aria-label="Send"
              className="flex size-8 shrink-0 items-center justify-center rounded-full text-magenta-deep transition-colors hover:bg-blush disabled:opacity-40 disabled:hover:bg-transparent"
            >
              <Send size={20} strokeWidth={1.5} />
            </button>
          </div>

          <div className="mt-2 flex items-center gap-4 text-[#52525b]">
            <div ref={emojiRef} className="relative">
              <button
                type="button"
                onClick={() => setEmojiOpen((v) => !v)}
                aria-label="Add emoji"
                aria-expanded={emojiOpen}
                className="flex size-6 items-center justify-center rounded transition-colors hover:text-magenta-deep"
              >
                <Smile size={20} strokeWidth={1.5} />
              </button>
              {emojiOpen && (
                <div
                  role="dialog"
                  aria-label="Emoji"
                  className="absolute bottom-9 left-0 z-20 grid w-[232px] grid-cols-8 gap-0.5 rounded-xl border border-black/[0.06] bg-white p-2 shadow-[0_8px_24px_rgba(0,0,0,0.12)]"
                >
                  {EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => insertEmoji(emoji)}
                      className="flex size-7 items-center justify-center rounded text-[17px] hover:bg-blush"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {/* Formatting and attachments are in the design but need message
                storage changes first — shown, but not clickable yet. */}
            <button
              type="button"
              disabled
              title="Coming soon"
              aria-label="Text formatting (coming soon)"
              className="flex size-6 items-center justify-center opacity-50"
            >
              <Type size={20} strokeWidth={1.5} />
            </button>
            <button
              type="button"
              disabled
              title="Coming soon"
              aria-label="Attach a file (coming soon)"
              className="flex size-6 items-center justify-center opacity-50"
            >
              <Paperclip size={20} strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
