import { redirect } from "next/navigation";
import { OrderDetails } from "@/components/orders/OrderDetails";
import { OrderStatsCards } from "@/components/orders/OrderStats";
import { OrdersTable } from "@/components/orders/OrdersTable";
import { Modal } from "@/components/ui/Modal";
import { ListPagination } from "@/components/ui/ListPagination";
import { ListSearch } from "@/components/ui/ListSearch";
import { ORDERS_PAGE_SIZE } from "@/lib/order-types";
import { getOrderDetail, getOrderStats, getOrdersPage } from "@/lib/orders";
import { ordersHref } from "@/lib/orders-url";

export const metadata = { title: "Orders" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default async function OrdersPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const query = first(params.q);
  const requested = Number.parseInt(first(params.page), 10);
  const viewId = first(params.view);

  const [data, stats] = await Promise.all([
    getOrdersPage(query, Number.isFinite(requested) ? requested : 1),
    getOrderStats(),
  ]);

  if (Number.isFinite(requested) && requested !== data.page && requested > 1) {
    redirect(ordersHref({ q: data.query, page: data.page, view: viewId || undefined }));
  }

  const closeHref = ordersHref({ q: data.query, page: data.page });

  let modal = null;
  if (viewId) {
    const order = await getOrderDetail(viewId);
    if (!order) redirect(closeHref);
    modal = (
      <Modal
        key={order.id}
        title="Order Details"
        subtitle={`#${order.orderNumber}`}
        subtitleMono
        size="md"
        closeHref={closeHref}
      >
        <OrderDetails order={order} closeHref={closeHref} />
      </Modal>
    );
  }

  return (
    <div className="px-4 pb-10 pt-8 sm:px-8">
      <h2 className="text-[18px] font-medium text-[#1b1b1b]">Manage and Track Customer Orders</h2>

      <div className="mt-8">
        <ListSearch
          basePath="/orders"
          initialQuery={data.query}
          placeholder="Search Customer, Order ID..."
          label="Search orders"
        />
      </div>

      <div className="mt-14">
        <OrderStatsCards stats={stats} />
      </div>

      <div className="mt-14">
        <OrdersTable rows={data.rows} query={data.query} page={data.page} />
        <ListPagination
          basePath="/orders"
          page={data.page}
          pageCount={data.pageCount}
          pageSize={ORDERS_PAGE_SIZE}
          total={data.total}
          query={data.query}
          noun="orders"
        />
      </div>

      {modal}
    </div>
  );
}
