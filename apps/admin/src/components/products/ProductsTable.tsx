import { SquarePen } from "lucide-react";
import Link from "next/link";
import type { ProductRow } from "@/lib/product-types";
import { formatNgn } from "@/lib/format";
import { productsHref } from "@/lib/products-url";
import { DeleteProductButton } from "./DeleteProductButton";

const TH = "whitespace-nowrap px-3 py-[22px] text-left text-[13px] font-semibold text-[#111]";
const TD = "px-3 text-[12px] text-[#1b1b1b]";

function Thumb({ src, name }: { src: string | null; name: string }) {
  if (!src) {
    return (
      <span
        aria-hidden="true"
        className="block h-[57px] w-[54px] shrink-0 rounded-[4px] bg-gradient-to-b from-lavender-light to-blush"
      />
    );
  }
  return (
    // Product images are plain URLs (the storefront renders them the same way).
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={name}
      width={54}
      height={57}
      loading="lazy"
      className="h-[57px] w-[54px] shrink-0 rounded-[4px] bg-surface object-cover"
    />
  );
}

export function ProductsTable({
  rows,
  query,
  page,
}: {
  rows: ProductRow[];
  query: string;
  page: number;
}) {
  return (
    <div className="overflow-x-auto rounded-2xl bg-white">
      <table className="w-full min-w-[960px] border-collapse">
        <thead>
          <tr className="border-b border-[#ececec]">
            <th scope="col" className={`${TH} pl-6`}>Product</th>
            <th scope="col" className={TH}>Brand</th>
            <th scope="col" className={TH}>Category</th>
            <th scope="col" className={TH}>Price</th>
            <th scope="col" className={TH}>Stock</th>
            <th scope="col" className={TH}>Rating</th>
            <th scope="col" className={`${TH} text-center`}>Action</th>
            <th scope="col" className={`${TH} pr-6 text-center`}>Action</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={8} className="px-6 py-16 text-center text-[14px] text-[#71717a]">
                {query ? `No products match “${query}”.` : "No products yet — add your first one."}
              </td>
            </tr>
          ) : (
            rows.map((p) => (
              <tr key={p.id} className="h-[88px] border-b border-[#ececec] last:border-b-0">
                <td className="py-3 pl-6 pr-3">
                  <div className="flex items-center gap-4">
                    <Thumb src={p.image} name={p.name} />
                    <div className="min-w-0 max-w-[150px]">
                      <p className="line-clamp-2 text-[13px] leading-5 text-[#1b1b1b]" title={p.name}>
                        {p.name}
                      </p>
                      {p.scentProfile ? (
                        <p className="mt-1.5 truncate text-[10px] text-[#52525b]">{p.scentProfile}</p>
                      ) : null}
                    </div>
                  </div>
                </td>
                <td className={TD}>
                  <span className="line-clamp-2">{p.brandName ?? "—"}</span>
                </td>
                <td className={TD}>{p.categoryLabel}</td>
                <td className={`${TD} whitespace-nowrap`}>{formatNgn(p.price)}</td>
                <td className={`${TD} ${p.stock === 0 ? "font-medium text-negative" : ""}`}>
                  {p.stock === 0 ? "Out of stock" : p.stock}
                </td>
                <td className={`${TD} whitespace-nowrap`}>
                  {p.rating === null ? (
                    <span className="text-[#71717a]">No reviews</span>
                  ) : (
                    `${p.rating.toFixed(1)} (${p.reviewCount})`
                  )}
                </td>
                <td className="px-3 text-center">
                  <Link
                    href={productsHref({ q: query, page, edit: p.id })}
                    scroll={false}
                    aria-label={`Edit ${p.name}`}
                    className="inline-flex size-9 items-center justify-center rounded-lg text-[#1b1b1b] transition-colors hover:bg-blush hover:text-magenta-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-magenta-deep"
                  >
                    <SquarePen size={20} strokeWidth={1.5} />
                  </Link>
                </td>
                <td className="px-3 pr-6 text-center">
                  <DeleteProductButton id={p.id} name={p.name} />
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
