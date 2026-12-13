"use client";

import { useEffect } from "react";

/** Print / Save-as-PDF button for the invoice; optionally opens the dialog on load. */
export function PrintControls({ autoPrint }: { autoPrint: boolean }) {
  useEffect(() => {
    if (!autoPrint) return;
    const t = window.setTimeout(() => window.print(), 400);
    return () => window.clearTimeout(t);
  }, [autoPrint]);

  return (
    <div className="mb-8 flex justify-end gap-3 print:hidden">
      <button
        type="button"
        onClick={() => window.print()}
        className="inline-flex h-9 items-center rounded-lg bg-magenta-deep px-5 text-[13px] text-white hover:opacity-90"
      >
        Print / Save as PDF
      </button>
    </div>
  );
}
