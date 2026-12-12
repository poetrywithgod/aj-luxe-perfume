"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Bell, Menu } from "lucide-react";
import type { NotificationCounts } from "@/lib/dashboard-types";
import type { SessionAdmin } from "@/lib/auth";
import { titleForPath } from "./admin-nav";

function initialsOf(name: string): string {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "");
  return letters.join("") || "A";
}

function NotificationBell({ counts }: { counts: NotificationCounts }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const total = counts.pendingReviews + counts.pendingOrders;

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const items = [
    { href: "/reviews", count: counts.pendingReviews, text: "review", suffix: "awaiting moderation" },
    { href: "/orders", count: counts.pendingOrders, text: "order", suffix: "pending" },
  ].filter((item) => item.count > 0);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={total > 0 ? `Notifications (${total} need attention)` : "Notifications"}
        aria-expanded={open}
        className="relative flex size-9 items-center justify-center rounded-full text-[#9a8fa0] transition-colors hover:bg-black/5"
      >
        <Bell size={20} strokeWidth={1.75} />
        {total > 0 && (
          <span className="absolute right-[7px] top-[6px] size-[7px] rounded-full bg-[#ef4444] ring-2 ring-white" />
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-11 z-50 w-72 rounded-xl border border-black/[0.06] bg-white p-2 shadow-[0_8px_24px_rgba(0,0,0,0.12)]">
          <p className="px-3 pb-1 pt-2 text-[12px] font-semibold uppercase tracking-wide text-[#71717a]">
            Needs attention
          </p>
          {items.length === 0 ? (
            <p className="px-3 py-3 text-[13px] text-[#71717a]">You&apos;re all caught up.</p>
          ) : (
            <ul>
              {items.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className="block rounded-lg px-3 py-2.5 text-[13px] text-[#1b1b1b] hover:bg-lavender-light/50"
                  >
                    <span className="font-semibold">{item.count}</span>{" "}
                    {item.text}
                    {item.count === 1 ? "" : "s"} {item.suffix}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export function TopBar({
  admin,
  notifications,
  onOpenMenu,
}: {
  admin: SessionAdmin;
  notifications: NotificationCounts;
  onOpenMenu: () => void;
}) {
  const pathname = usePathname();

  return (
    <header className="flex h-20 shrink-0 items-center justify-between border-b border-black/[0.05] bg-white pl-4 pr-4 sm:pl-8 sm:pr-3">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Open menu"
          className="flex size-9 items-center justify-center rounded-lg text-charcoal hover:bg-black/5 lg:hidden"
        >
          <Menu size={22} strokeWidth={1.75} />
        </button>
        <h1 className="truncate text-[26px] font-normal leading-8 text-[#111]">
          {titleForPath(pathname)}
        </h1>
      </div>

      <div className="flex items-center gap-6">
        <NotificationBell counts={notifications} />
        <span aria-hidden="true" className="hidden h-9 w-px bg-black/[0.08] sm:block" />
        <div className="flex items-center gap-[14px]">
          <span
            aria-hidden="true"
            className="flex size-9 items-center justify-center rounded-full bg-blush text-[13px] font-semibold text-magenta-deep"
          >
            {initialsOf(admin.name)}
          </span>
          <div className="hidden min-w-0 sm:block">
            <p className="max-w-[160px] truncate text-[12px] leading-4 text-[#1b1b1b]">
              {admin.name}
            </p>
            <p className="text-[10px] font-bold leading-4 text-[#1b1b1b]">Admin</p>
          </div>
        </div>
      </div>
    </header>
  );
}
