import { prisma, withDbRetry } from "db";
import { formatMemberSince } from "@/lib/format";
import { ReviewsList, type ReviewItem } from "@/components/reviews/ReviewsList";

export const metadata = { title: "Reviews" };

const MODERATED_LIMIT = 50;

export default async function ReviewsPage() {
  const include = {
    product: { select: { name: true, images: true } },
    customer: { select: { firstName: true, lastName: true } },
  } as const;

  const [pending, moderated] = await Promise.all([
    withDbRetry(() =>
      prisma.review.findMany({
        where: { status: "PENDING" },
        orderBy: { createdAt: "asc" },
        include,
      }),
    ),
    withDbRetry(() =>
      prisma.review.findMany({
        where: { status: { in: ["CONFIRMED", "REJECTED"] } },
        orderBy: { createdAt: "desc" },
        take: MODERATED_LIMIT,
        include,
      }),
    ),
  ]);

  const toItem = (r: (typeof pending)[number]): ReviewItem => ({
    id: r.id,
    rating: r.rating,
    comment: r.comment,
    status: r.status,
    dateLabel: formatMemberSince(r.createdAt),
    productName: r.product.name,
    productImage: r.product.images[0] ?? null,
    customerName: r.customer
      ? `${r.customer.firstName} ${r.customer.lastName}`
      : "Guest",
  });

  return (
    <div className="px-4 pb-10 pt-6 sm:px-8">
      <p className="mb-8 text-[15px] leading-6 text-[#111]">
        Browse customer feedback and ratings.
      </p>

      <ReviewsList initialReviews={[...pending, ...moderated].map(toItem)} />
    </div>
  );
}
