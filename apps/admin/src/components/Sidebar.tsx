"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronLeft, LogOut, X } from "lucide-react";
import { MAIN_NAV, SETTINGS_NAV, isActivePath, type NavItem } from "./admin-nav";

type SidebarProps = {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  mobileOpen: boolean;
  onClose: () => void;
};

export function Sidebar({ collapsed, onToggleCollapsed, mobileOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  // Labels stay readable to screen readers when the rail is collapsed.
  const labelClass = collapsed ? "lg:sr-only" : "";
  const itemBase =
    "flex h-11 w-full items-center gap-[14px] rounded-[10px] px-[18px] text-[13px] font-medium transition-colors";
  const itemLayout = collapsed ? "lg:justify-center lg:px-0" : "";

  function renderLink({ href, label, Icon }: NavItem) {
    const active = isActivePath(pathname, href);
    return (
      <li key={href}>
        <Link
          href={href}
          onClick={onClose}
          title={collapsed ? label : undefined}
          aria-current={active ? "page" : undefined}
          className={`${itemBase} ${itemLayout} ${
            active
              ? "bg-lavender text-charcoal shadow-[0_2px_6px_rgba(0,0,0,0.18)]"
              : "text-white/80 hover:bg-white/10 hover:text-white"
          }`}
        >
          <Icon size={18} strokeWidth={1.75} className="shrink-0" />
          <span className={labelClass}>{label}</span>
        </Link>
      </li>
    );
  }

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Main navigation"
        className={`fixed inset-y-0 left-0 z-40 flex w-72 shrink-0 flex-col bg-magenta-deep text-white transition-[transform,width] duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        } ${collapsed ? "lg:w-[88px]" : "lg:w-72"}`}
      >
        <div
          className={`flex items-start justify-between gap-3 pb-[35px] pl-5 pr-[25px] pt-7 ${
            collapsed ? "lg:flex-col lg:items-center lg:px-0" : ""
          }`}
        >
          <Link href="/" onClick={onClose} className="flex min-w-0 items-center gap-[17px]">
            <Image
              src="/logo-mark.png"
              alt=""
              width={26}
              height={35}
              className="h-[35px] w-[26px] shrink-0 brightness-0 invert"
              priority
            />
            <span
              className={`truncate text-[17px] font-bold leading-6 ${collapsed ? "lg:sr-only" : ""}`}
            >
              AJ Luxe Perfume
            </span>
          </Link>

          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-pressed={collapsed}
            className="hidden size-[26px] shrink-0 items-center justify-center rounded-full bg-white/20 transition-colors hover:bg-white/30 lg:flex"
          >
            <ChevronLeft
              size={15}
              strokeWidth={2.25}
              className={`transition-transform ${collapsed ? "rotate-180" : ""}`}
            />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="flex size-[26px] shrink-0 items-center justify-center rounded-full bg-white/20 lg:hidden"
          >
            <X size={15} strokeWidth={2.25} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-4">
          <ul className="space-y-0.5">{MAIN_NAV.map(renderLink)}</ul>
        </nav>

        <div className="px-4 pb-6">
          <ul className="space-y-1.5">
            {renderLink(SETTINGS_NAV)}
            <li>
              <button
                type="button"
                onClick={handleSignOut}
                title={collapsed ? "Sign Out" : undefined}
                className={`${itemBase} ${itemLayout} text-white/80 hover:bg-white/10 hover:text-white`}
              >
                <LogOut size={18} strokeWidth={1.75} className="shrink-0" />
                <span className={labelClass}>Sign Out</span>
              </button>
            </li>
          </ul>
        </div>
      </aside>
    </>
  );
}
