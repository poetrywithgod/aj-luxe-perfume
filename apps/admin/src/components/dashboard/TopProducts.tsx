import type { TopProduct } from "@/lib/dashboard-types";
import { formatNaira } from "@/lib/format";

export function TopProducts({ products }: { products: TopProduct[] }) {
  return (
    <section className="min-h-[555px] min-w-0 rounded-3xl border border-black/[0.04] bg-white">
      <h2 className="px-6 pt-[30px] pb-[37px] text-[17px] font-medium leading-5 text-[#1b1b1b]">
        Top Performing Product
      </h2>

      {products.length === 0 ? (
        <p className="px-6 py-10 text-center text-[14px] text-[#71717a]">
          No sales in this period yet.
        </p>
      ) : (
        <ol className="space-y-[5px] px-[18px] pb-6">
          {products.map((product) => (
            <li
              key={product.id}
              className="flex h-[78px] items-center justify-between gap-4 rounded-lg bg-blush px-5"
            >
              <div className="min-w-0">
                <p className="truncate text-[13px] leading-5 text-[#1b1b1b]">{product.name}</p>
                <p className="text-[10px] leading-4 text-[#52525b]">
                  {product.units} {product.units === 1 ? "sale" : "sales"}
                </p>
              </div>
              <p className="shrink-0 whitespace-nowrap text-[17px] font-medium text-[#1b1b1b]">
                {formatNaira(product.revenue)}
              </p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
