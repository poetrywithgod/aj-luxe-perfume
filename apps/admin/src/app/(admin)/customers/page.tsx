import { redirect } from "next/navigation";
import { CustomerProfile } from "@/components/customers/CustomerProfile";
import { CustomerStatsCards } from "@/components/customers/CustomerStats";
import { CustomersTable } from "@/components/customers/CustomersTable";
import { ListPagination } from "@/components/ui/ListPagination";
import { ListSearch } from "@/components/ui/ListSearch";
import { Modal } from "@/components/ui/Modal";
import { CUSTOMERS_PAGE_SIZE } from "@/lib/customer-types";
import { getCustomerProfile, getCustomerStats, getCustomersPage } from "@/lib/customers";
import { customersHref } from "@/lib/customers-url";

export const metadata = { title: "Customer" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default async function CustomersPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const query = first(params.q);
  const requested = Number.parseInt(first(params.page), 10);
  const viewId = first(params.view);

  const [data, stats] = await Promise.all([
    getCustomersPage(query, Number.isFinite(requested) ? requested : 1),
    getCustomerStats(),
  ]);

  if (Number.isFinite(requested) && requested !== data.page && requested > 1) {
    redirect(customersHref({ q: data.query, page: data.page, view: viewId || undefined }));
  }

  const closeHref = customersHref({ q: data.query, page: data.page });

  let modal = null;
  if (viewId) {
    const profile = await getCustomerProfile(viewId);
    if (!profile) redirect(closeHref);
    modal = (
      <Modal key={profile.id} title={`${profile.name} — profile`} headerless size="sm" closeHref={closeHref}>
        <CustomerProfile profile={profile} closeHref={closeHref} />
      </Modal>
    );
  }

  return (
    <div className="px-4 pb-10 pt-8 sm:px-8">
      <h2 className="text-[18px] font-medium text-[#1b1b1b]">Manage and View Customer Information</h2>

      <div className="mt-8">
        <ListSearch
          basePath="/customers"
          initialQuery={data.query}
          placeholder="Search Customer, Order ID..."
          label="Search customers"
        />
      </div>

      <div className="mt-14">
        <CustomerStatsCards stats={stats} />
      </div>

      <div className="mt-14">
        <CustomersTable rows={data.rows} query={data.query} page={data.page} />
        <ListPagination
          basePath="/customers"
          page={data.page}
          pageCount={data.pageCount}
          pageSize={CUSTOMERS_PAGE_SIZE}
          total={data.total}
          query={data.query}
          noun="customers"
        />
      </div>

      {modal}
    </div>
  );
}
