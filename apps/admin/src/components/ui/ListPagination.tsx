import Link from "next/link";

const BASE =
  "inline-flex h-9 items-center justify-center rounded-lg bg-white px-5 text-[13px] text-[#1b1b1b] shadow-[0_1px_2px_rgba(0,0,0,0.04)]";

export function ListPagination({
  basePath,
  page,
  pageCount,
  pageSize,
  total,
  query,
  noun,
}: {
  basePath: string;
  page: number;
  pageCount: number;
  pageSize: number;
  total: number;
  query: string;
  /** Plural noun for the "Showing 1-8 of 20 products" line. */
  noun: string;
}) {
  const href = (target: number) => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (target > 1) params.set("page", String(target));
    const qs = params.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
      <p className="text-[13px] text-[#52525b]">
        Showing {from}-{to} of {new Intl.NumberFormat("en-NG").format(total)} {noun}
      </p>
      <nav aria-label="Pagination" className="flex items-center gap-5">
        {page > 1 ? (
          <Link href={href(page - 1)} className={`${BASE} hover:bg-blush`} rel="prev">
            Previous
          </Link>
        ) : (
          <span aria-disabled="true" className={`${BASE} cursor-not-allowed opacity-50`}>
            Previous
          </span>
        )}
        {page < pageCount ? (
          <Link href={href(page + 1)} className={`${BASE} hover:bg-blush`} rel="next">
            Next
          </Link>
        ) : (
          <span aria-disabled="true" className={`${BASE} cursor-not-allowed opacity-50`}>
            Next
          </span>
        )}
      </nav>
    </div>
  );
}
