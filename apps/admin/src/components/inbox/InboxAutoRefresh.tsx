"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// The conversation list is server-rendered, so unread badges and previews
// only change when the page re-renders. Re-fetch it every so often while
// the tab is visible, so new customer messages show up without a click.
export function InboxAutoRefresh({ intervalMs = 15000 }: { intervalMs?: number }) {
  const router = useRouter();

  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, intervalMs);
    return () => clearInterval(id);
  }, [router, intervalMs]);

  return null;
}
