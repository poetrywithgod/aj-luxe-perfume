"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

/** The copy icon beside the email in the profile modal. */
export function CopyEmailButton({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked (insecure context / permissions): nothing useful to show.
    }
  }

  return (
    <button
      type="button"
      onClick={() => void copy()}
      aria-label={copied ? "Email copied" : "Copy email address"}
      className="inline-flex size-9 shrink-0 items-center justify-center rounded-full hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-magenta-deep"
    >
      {copied ? (
        <Check size={20} strokeWidth={1.75} className="text-[#1a7a38]" />
      ) : (
        <Copy size={20} strokeWidth={1.5} />
      )}
    </button>
  );
}
