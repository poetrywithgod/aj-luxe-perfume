"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import type { SessionAdmin } from "@/lib/auth";
import type { NotificationCounts } from "@/lib/dashboard-types";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";

const STORAGE_KEY = "aj_admin_sidebar_collapsed";
const CHANGE_EVENT = "aj-admin-sidebar-change";

// The collapsed/expanded choice is a per-browser convenience: localStorage
// when available, an in-memory fallback otherwise (private windows etc.).
let memoryCollapsed = false;

function readCollapsed(): boolean {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored !== null) return stored === "1";
  } catch {
    // storage unavailable — fall through to the in-memory value
  }
  return memoryCollapsed;
}

function writeCollapsed(value: boolean) {
  memoryCollapsed = value;
  try {
    window.localStorage.setItem(STORAGE_KEY, value ? "1" : "0");
  } catch {
    // ignore — the in-memory value above still applies for this session
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

export function AdminShell({
  admin,
  notifications,
  children,
}: {
  admin: SessionAdmin;
  notifications: NotificationCounts;
  children: ReactNode;
}) {
  const collapsed = useSyncExternalStore(subscribe, readCollapsed, () => false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex h-dvh overflow-hidden bg-surface">
      <Sidebar
        collapsed={collapsed}
        onToggleCollapsed={() => writeCollapsed(!collapsed)}
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          admin={admin}
          notifications={notifications}
          onOpenMenu={() => setMobileOpen(true)}
        />
        <main className="min-h-0 flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
