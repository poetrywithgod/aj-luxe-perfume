import { formatCompact, formatNgn, formatOrderDate } from "@/lib/format";
import { customerCode, type CustomerRow } from "@/lib/customer-types";
import { customersHref } from "@/lib/customers-url";
import { CustomerActions } from "./CustomerActions";
import { CustomerStatusBadge } from "./CustomerStatusBadge";

const TH = "whitespace-nowrap px-3 py-[22px] text-left text-[13px] font-semibold leading-4 text-[#111]";
const TD = "px-3 text-[12px] text-[#1b1b1b]";

export function CustomersTable({
  rows,
  query,
  page,
}: {
  rows: CustomerRow[];
  query: string;
  page: number;
}) {
  return (
    <div className="overflow-x-auto rounded-2xl bg-white md:min-h-[744px]">
      <table className="w-full min-w-[1000px] border-collapse">
        <thead>
          <tr className="border-b border-[#ececec]">
            <th scope="col" className={`${TH} pl-6`}>Customer ID</th>
            <th scope="col" className={TH}>Customer</th>
            <th scope="col" className={TH}>Email</th>
            <th scope="col" className={TH}>Avg. Order</th>
            <th scope="col" className={TH}>Date Joined</th>
            <th scope="col" className={TH}>Total Spendings</th>
            <th scope="col" className={`${TH} text-center`}>Status</th>
            <th scope="col" className={`${TH} pr-6 text-center`}>Action</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={8} className="px-6 py-16 text-center text-[14px] text-[#71717a]">
                {query ? `No customers match “${query}”.` : "No customers yet."}
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={row.id} className="h-[85px] border-b border-[#ececec] last:border-b-0">
                <td className={`${TD} pl-6 font-mono`}>{customerCode(row.customerNumber)}</td>
                <td className={`${TD} max-w-[160px]`}>{row.name}</td>
                <td className={`${TD} max-w-[200px] break-all`}>{row.email}</td>
                <td className={`${TD} whitespace-nowrap`}>
                  {row.avgOrderValue > 0 ? formatNgn(row.avgOrderValue) : "-"}
                </td>
                <td className={`${TD} whitespace-nowrap`}>{formatOrderDate(row.joinedAt)}</td>
                <td className={`${TD} whitespace-nowrap`}>
                  NGN {formatCompact(row.totalSpent).toUpperCase()}
                </td>
                <td className={`${TD} text-center`}>
                  <CustomerStatusBadge status={row.status} />
                </td>
                <td className={`${TD} pr-6 text-center`}>
                  <CustomerActions
                    customer={{ id: row.id, name: row.name, email: row.email, status: row.status }}
                    viewHref={customersHref({ q: query, page, view: row.id })}
                  />
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
