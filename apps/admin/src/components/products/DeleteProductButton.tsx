"use client";

import { Loader2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export function DeleteProductButton({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onClose = () => setError(null);
    dialog.addEventListener("close", onClose);
    return () => dialog.removeEventListener("close", onClose);
  }, []);

  async function confirmDelete() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok && res.status !== 404) {
        setError(data.error ?? "Could not delete the product.");
        return;
      }
      dialogRef.current?.close();
      router.refresh();
    } catch {
      setError("Network error — check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        aria-label={`Delete ${name}`}
        className="inline-flex size-9 items-center justify-center rounded-lg text-[#1b1b1b] transition-colors hover:bg-negative/10 hover:text-negative focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-magenta-deep"
      >
        <Trash2 size={20} strokeWidth={1.5} />
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={`delete-${id}-title`}
        className="m-auto w-[min(92vw,420px)] rounded-2xl text-left border-0 bg-white p-0 shadow-2xl backdrop:bg-black/40"
      >
        <div className="p-6">
          <h2 id={`delete-${id}-title`} className="text-[18px] font-medium text-[#1b1b1b]">
            Delete this product?
          </h2>
          <p className="mt-2 text-[14px] leading-6 text-[#52525b]">
            <span className="font-medium text-[#1b1b1b]">{name}</span> will be removed from the
            storefront, along with its reviews. This can&apos;t be undone.
          </p>
          {error ? (
            <p role="alert" className="mt-3 rounded-lg bg-negative/10 px-3 py-2 text-[13px] text-negative">
              {error}
            </p>
          ) : null}
          <div className="mt-6 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              disabled={busy}
              className="h-10 rounded-xl border border-[#d4d4d8] px-5 text-[14px] text-[#1b1b1b] hover:bg-surface disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmDelete}
              disabled={busy}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-negative px-5 text-[14px] font-medium text-white hover:brightness-95 disabled:opacity-70"
            >
              {busy ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : null}
              {busy ? "Deleting…" : "Delete"}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
