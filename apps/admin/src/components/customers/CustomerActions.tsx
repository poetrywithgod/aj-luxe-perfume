"use client";

import { Ban, Crown, Eye, Mail, MessageSquare, User, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CustomerStatusValue, SettableCustomerStatus } from "@/lib/customer-types";

type Props = {
  customer: { id: string; name: string; email: string; status: CustomerStatusValue };
  /** /customers URL that opens this customer's profile modal. */
  viewHref: string;
};

const WIDTH = 270;
const GAP = 8;

/**
 * The eye button in each row. Opens the "Actions" menu from the design. The menu
 * is positioned with `fixed` so the table's horizontal scroll container can't clip
 * it, and it flips above the button when there isn't room underneath.
 */
export function CustomerActions({ customer, viewHref }: Props) {
  const router = useRouter();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isVip = customer.status === "VIP";
  const isBlocked = customer.status === "BLOCKED";

  function close() {
    setOpen(false);
    setPos(null);
    setError(null);
  }

  // Place the menu once it has been measured.
  useLayoutEffect(() => {
    if (!open || !buttonRef.current || !menuRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const height = menuRef.current.offsetHeight;
    let top = rect.bottom + GAP;
    if (top + height > window.innerHeight - GAP) {
      top = Math.max(GAP, rect.top - height - GAP);
    }
    const left = Math.min(
      Math.max(GAP, rect.right - WIDTH),
      Math.max(GAP, window.innerWidth - WIDTH - GAP),
    );
    setPos({ top, left });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (menuRef.current?.contains(target) || buttonRef.current?.contains(target)) return;
      close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        close();
        buttonRef.current?.focus();
      }
    };
    const onMove = () => close();
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onMove);
    window.addEventListener("scroll", onMove, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onMove);
      window.removeEventListener("scroll", onMove, true);
    };
  }, [open]);

  async function setStatus(status: SettableCustomerStatus) {
    if (
      status === "BLOCKED" &&
      !window.confirm(
        `Block ${customer.name}? They won't be able to place new orders until you unblock them.`,
      )
    ) {
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/customers/${customer.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        setError(data?.error ?? "Could not update the customer. Try again.");
        return;
      }
      close();
      router.refresh();
    } catch {
      setError("Network problem. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Actions for ${customer.name}`}
        onClick={() => (open ? close() : setOpen(true))}
        className="inline-flex size-9 items-center justify-center rounded-full text-[#1b1b1b] hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-magenta-deep"
      >
        <Eye size={18} strokeWidth={1.75} />
      </button>

      {open ? (
        <div
          ref={menuRef}
          role="menu"
          aria-label="Actions"
          style={{
            position: "fixed",
            width: WIDTH,
            top: pos?.top ?? 0,
            left: pos?.left ?? 0,
            visibility: pos ? "visible" : "hidden",
          }}
          className="z-50 overflow-hidden rounded-2xl bg-white text-left shadow-[0_8px_30px_rgba(0,0,0,0.18)]"
        >
          <p className="bg-[#e4e8f4] px-5 py-3.5 text-[14px] font-medium text-[#111]">Actions</p>

          <div className="px-2 py-2">
            <MenuLink
              href={viewHref}
              Icon={User}
              title="View Profile"
              note="See Detailed Customer Info"
              onNavigate={close}
            />
            <MenuLink
              href={`mailto:${customer.email}`}
              external
              Icon={Mail}
              title="Send Email"
              note={customer.email}
              onNavigate={close}
            />
            <MenuLink
              href={`/api/customers/${customer.id}/message`}
              external
              Icon={MessageSquare}
              title="Send Message"
              note="Send Direct Message"
              onNavigate={close}
            />
          </div>

          <div className="mx-4 border-t border-[#ececec]" />

          <div className="px-2 py-2">
            {isBlocked ? null : (
              <MenuButton
                Icon={Crown}
                title={isVip ? "Remove VIP" : "Mark As VIP"}
                note={isVip ? "Return to a regular customer" : "Promote to VIP"}
                disabled={saving}
                onClick={() => void setStatus(isVip ? "ACTIVE" : "VIP")}
              />
            )}
            <MenuButton
              Icon={Ban}
              title={isBlocked ? "Unblock Customer" : "Block Customer"}
              note={isBlocked ? "Allow purchases again" : "Prevent future purchases"}
              danger={!isBlocked}
              disabled={saving}
              onClick={() => void setStatus(isBlocked ? "ACTIVE" : "BLOCKED")}
            />
          </div>

          {error ? (
            <p role="alert" className="border-t border-[#ececec] px-5 py-3 text-[12px] text-negative">
              {error}
            </p>
          ) : null}
        </div>
      ) : null}
    </>
  );
}

const ROW =
  "flex w-full items-center gap-4 rounded-xl px-3 py-3 text-left hover:bg-[#f4f4f6] focus-visible:bg-[#f4f4f6] focus-visible:outline-none disabled:opacity-60";

function Label({ title, note, danger }: { title: string; note: string; danger?: boolean }) {
  return (
    <span className="min-w-0">
      <span className={`block text-[14px] font-medium ${danger ? "text-[#a01818]" : "text-[#111]"}`}>
        {title}
      </span>
      <span
        className={`mt-0.5 block truncate text-[12px] ${danger ? "text-[#a01818]" : "text-[#1b1b1b]"}`}
      >
        {note}
      </span>
    </span>
  );
}

function MenuLink({
  href,
  Icon,
  title,
  note,
  external,
  onNavigate,
}: {
  href: string;
  Icon: LucideIcon;
  title: string;
  note: string;
  external?: boolean;
  onNavigate: () => void;
}) {
  const icon = <Icon size={18} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />;
  return external ? (
    <a href={href} role="menuitem" className={ROW} onClick={onNavigate}>
      {icon}
      <Label title={title} note={note} />
    </a>
  ) : (
    <Link href={href} role="menuitem" className={ROW} onClick={onNavigate} scroll={false}>
      {icon}
      <Label title={title} note={note} />
    </Link>
  );
}

function MenuButton({
  Icon,
  title,
  note,
  danger,
  disabled,
  onClick,
}: {
  Icon: LucideIcon;
  title: string;
  note: string;
  danger?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button type="button" role="menuitem" disabled={disabled} onClick={onClick} className={ROW}>
      <Icon
        size={18}
        strokeWidth={1.5}
        className={`shrink-0 ${danger ? "text-[#a01818]" : ""}`}
        aria-hidden="true"
      />
      <Label title={title} note={note} danger={danger} />
    </button>
  );
}
