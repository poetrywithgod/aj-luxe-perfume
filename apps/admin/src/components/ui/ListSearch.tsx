"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/** Search box for list pages: updates ?q= (debounced) and resets to page 1. */
export function ListSearch({
  basePath,
  initialQuery,
  placeholder,
  label,
}: {
  basePath: string;
  initialQuery: string;
  placeholder: string;
  label: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState(initialQuery);
  const lastPushed = useRef(initialQuery);

  // Follow the URL when it changes underneath us (back/forward, clearing).
  useEffect(() => {
    if (initialQuery !== lastPushed.current) {
      lastPushed.current = initialQuery;
      setValue(initialQuery);
    }
  }, [initialQuery]);

  useEffect(() => {
    const next = value.trim();
    if (next === lastPushed.current) return;
    const timer = window.setTimeout(() => {
      lastPushed.current = next;
      router.replace(next ? `${basePath}?q=${encodeURIComponent(next)}` : basePath);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [value, router, basePath]);

  return (
    <form
      role="search"
      onSubmit={(e) => e.preventDefault()}
      className="flex h-11 items-center gap-3 rounded-xl border border-[#c9c9c9] bg-transparent px-4 focus-within:border-magenta-deep focus-within:ring-2 focus-within:ring-magenta-deep/15"
    >
      <Search size={20} strokeWidth={1.5} className="shrink-0 text-[#1b1b1b]" aria-hidden="true" />
      <input
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        aria-label={label}
        maxLength={100}
        className="h-full min-w-0 flex-1 bg-transparent text-[14px] text-[#1b1b1b] outline-none placeholder:text-[#b5b5b5]"
      />
    </form>
  );
}
