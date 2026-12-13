"use client";

import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";

/**
 * Page-level modal driven by the URL (e.g. /products?modal=new): the server page
 * decides whether to render it, closing navigates back to `closeHref`. Uses the
 * native <dialog>, so Esc, focus trapping and the backdrop come for free.
 */
export function Modal({
  title,
  subtitle,
  subtitleMono = false,
  size = "lg",
  headerless = false,
  closeHref,
  children,
}: {
  title: string;
  subtitle?: string;
  /** Set the subtitle in a monospace face (used for order numbers). */
  subtitleMono?: boolean;
  size?: "sm" | "md" | "lg";
  /** No title band or close icon; the content brings its own Close button. `title` becomes the accessible label. */
  headerless?: boolean;
  closeHref: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={headerless ? undefined : "modal-title"}
      aria-label={headerless ? title : undefined}
      onClose={() => router.replace(closeHref, { scroll: false })}
      onClick={(e) => {
        // A click on the dialog element itself (not its content) is a backdrop click.
        if (e.target === ref.current) ref.current?.close();
      }}
      className={`m-auto ${size === "sm" ? "w-[min(96vw,612px)]" : size === "md" ? "w-[min(96vw,774px)]" : "w-[min(96vw,980px)]"} max-h-[92dvh] overflow-hidden rounded-3xl border-0 bg-surface p-0 text-left text-[#1b1b1b] shadow-2xl backdrop:bg-black/35 open:flex open:flex-col`}
    >
      {headerless ? null : (
      <header className="flex shrink-0 items-start justify-between gap-4 bg-[#e4e8f4] px-6 py-7 sm:px-12 sm:py-9">
        <div>
          <h2 id="modal-title" className="text-[22px] font-semibold leading-8 sm:text-[24px]">
            {title}
          </h2>
          {subtitle ? (
            <p
              className={`mt-1.5 text-[15px] sm:text-[20px] ${subtitleMono ? "font-mono tracking-wide" : ""}`}
            >
              {subtitle}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={() => ref.current?.close()}
          aria-label="Close"
          className="-mr-2 inline-flex size-10 shrink-0 items-center justify-center rounded-full hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-magenta-deep"
        >
          <X size={26} strokeWidth={1.75} />
        </button>
      </header>
      )}
      <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
    </dialog>
  );
}
