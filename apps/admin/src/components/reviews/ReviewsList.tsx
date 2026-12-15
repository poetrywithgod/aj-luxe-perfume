"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ImageIcon, Star, Trash2, X } from "lucide-react";

export type ReviewStatusValue = "PENDING" | "CONFIRMED" | "REJECTED";

export type ReviewItem = {
  id: string;
  rating: number;
  comment: string;
  status: ReviewStatusValue;
  /** Pre-formatted on the server (store time), e.g. 24-Feb-2026. */
  dateLabel: string;
  productName: string;
  productImage: string | null;
  customerName: string;
};

const STATUS_STYLES: Record<ReviewStatusValue, string> = {
  CONFIRMED: "bg-[#22b14c]",
  PENDING: "bg-[#e8a317]",
  REJECTED: "bg-negative",
};

const STATUS_LABELS: Record<ReviewStatusValue, string> = {
  CONFIRMED: "Confirmed",
  PENDING: "Pending",
  REJECTED: "Rejected",
};

function Stars({ rating }: { rating: number }) {
  return (
    <div className="mt-1 flex items-center gap-0.5" role="img" aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          size={16}
          strokeWidth={1.5}
          className={i < rating ? "fill-[#f6c026] text-[#f6c026]" : "fill-transparent text-[#f6c026]/40"}
        />
      ))}
    </div>
  );
}

function ProductPhoto({ src, name }: { src: string | null; name: string }) {
  if (!src) {
    return (
      <span
        aria-hidden="true"
        className="flex h-[100px] w-[87px] shrink-0 items-center justify-center bg-gradient-to-b from-lavender-light to-blush text-magenta-deep/60"
      >
        <ImageIcon size={26} strokeWidth={1.25} />
      </span>
    );
  }
  return (
    // Product images are plain URLs (the storefront renders them the same way).
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={name}
      width={87}
      height={100}
      loading="lazy"
      className="h-[100px] w-[87px] shrink-0 bg-surface object-cover"
    />
  );
}

function ReviewCard({
  review,
  busy,
  onModerate,
  onDelete,
}: {
  review: ReviewItem;
  busy: boolean;
  onModerate: (status: "CONFIRMED" | "REJECTED") => void;
  onDelete: () => void;
}) {
  return (
    <article className="flex flex-wrap items-center gap-x-[18px] gap-y-4 rounded-2xl bg-white py-[30px] pr-6 sm:flex-nowrap">
      <ProductPhoto src={review.productImage} name={review.productName} />

      <div className="min-w-0 flex-1">
        <span
          className={`inline-flex rounded-lg px-3 py-1 text-[12px] font-medium leading-4 text-white ${STATUS_STYLES[review.status]}`}
        >
          {STATUS_LABELS[review.status]}
        </span>
        <p className="mt-2 text-[13px] leading-5 text-[#111]">{review.customerName}</p>
        <p className="text-[14px] leading-5 text-[#111]">
          {review.productName}
          <span className="ml-3 text-[13px] text-[#52525b]">{review.dateLabel}</span>
        </p>
        <Stars rating={review.rating} />
        <p className="mt-1 text-[12px] leading-5 text-[#3f3f46]">{review.comment}</p>
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
        {review.status === "PENDING" && (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() => onModerate("CONFIRMED")}
              className="flex items-center gap-1.5 rounded-lg bg-magenta-deep px-3 py-2 text-[12px] font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              <Check size={14} /> Approve
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onModerate("REJECTED")}
              className="flex items-center gap-1.5 rounded-lg border border-[#d4d4d8] px-3 py-2 text-[12px] font-medium text-[#111] transition-colors hover:bg-surface disabled:opacity-60"
            >
              <X size={14} /> Reject
            </button>
          </>
        )}
        <button
          type="button"
          disabled={busy}
          onClick={onDelete}
          aria-label={`Delete review by ${review.customerName}`}
          className="flex size-9 items-center justify-center rounded-full text-[#3f3f46] transition-colors hover:bg-[#fde8e8] hover:text-negative disabled:opacity-60"
        >
          <Trash2 size={20} strokeWidth={1.75} />
        </button>
      </div>
    </article>
  );
}

export function ReviewsList({ initialReviews }: { initialReviews: ReviewItem[] }) {
  const router = useRouter();
  const [reviews, setReviews] = useState(initialReviews);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function moderate(id: string, status: "CONFIRMED" | "REJECTED") {
    setError(null);
    setBusyId(id);
    // Optimistic — the card moves out of "Pending" straight away; rolled
    // back below if the request fails.
    const prev = reviews;
    setReviews((list) => list.map((r) => (r.id === id ? { ...r, status } : r)));

    const res = await fetch(`/api/reviews/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    }).catch(() => null);
    setBusyId(null);

    if (res?.ok) {
      router.refresh(); // keeps the bell's pending count honest
    } else {
      setReviews(prev);
      const data = await res?.json().catch(() => null);
      setError(data?.error ?? "Couldn't update that review. Please try again.");
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this review? This can't be undone.")) return;
    setError(null);
    setBusyId(id);
    const prev = reviews;
    setReviews((list) => list.filter((r) => r.id !== id));

    const res = await fetch(`/api/reviews/${id}`, { method: "DELETE" }).catch(() => null);
    setBusyId(null);

    if (res?.ok) {
      router.refresh();
    } else {
      setReviews(prev);
      const data = await res?.json().catch(() => null);
      setError(data?.error ?? "Couldn't delete that review. Please try again.");
    }
  }

  const pending = reviews.filter((r) => r.status === "PENDING");
  const moderated = reviews.filter((r) => r.status !== "PENDING");

  const renderCards = (items: ReviewItem[]) => (
    <div className="flex flex-col gap-7">
      {items.map((r) => (
        <ReviewCard
          key={r.id}
          review={r}
          busy={busyId === r.id}
          onModerate={(status) => moderate(r.id, status)}
          onDelete={() => remove(r.id)}
        />
      ))}
    </div>
  );

  return (
    <div className="space-y-8">
      {error && (
        <p role="alert" className="rounded-lg border border-negative/30 bg-[#fde8e8] px-4 py-3 text-[13px] text-negative">
          {error}
        </p>
      )}

      {reviews.length === 0 ? (
        <p className="rounded-2xl bg-white px-6 py-16 text-center text-[14px] text-[#71717a]">
          No reviews yet.
        </p>
      ) : (
        <>
          {pending.length > 0 && (
            <section aria-label="Awaiting moderation">
              {moderated.length > 0 && (
                <h2 className="mb-4 text-[14px] font-bold text-[#111]">
                  Awaiting moderation ({pending.length})
                </h2>
              )}
              {renderCards(pending)}
            </section>
          )}
          {moderated.length > 0 && (
            <section aria-label="Moderated reviews">
              {pending.length > 0 && (
                <h2 className="mb-4 text-[14px] font-bold text-[#111]">Moderated</h2>
              )}
              {renderCards(moderated)}
            </section>
          )}
        </>
      )}
    </div>
  );
}
