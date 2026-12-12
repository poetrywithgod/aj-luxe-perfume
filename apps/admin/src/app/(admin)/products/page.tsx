import { Plus } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ProductModal } from "@/components/products/ProductModal";
import { ProductsTable } from "@/components/products/ProductsTable";
import { ListPagination } from "@/components/ui/ListPagination";
import { ListSearch } from "@/components/ui/ListSearch";
import { EMPTY_PRODUCT_FORM, PRODUCTS_PAGE_SIZE } from "@/lib/product-types";
import { productsHref } from "@/lib/products-url";
import { getBrandAndCollectionNames, getProductForForm, getProductsPage } from "@/lib/products";

export const metadata = { title: "Products" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default async function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const query = first(params.q);
  const requested = Number.parseInt(first(params.page), 10);
  const wantsNew = first(params.modal) === "new";
  const editId = first(params.edit);

  const data = await getProductsPage(query, Number.isFinite(requested) ? requested : 1);

  // Out-of-range page (e.g. after deleting the last item on it): jump to the last.
  if (Number.isFinite(requested) && requested !== data.page && requested > 1) {
    redirect(productsHref({ q: data.query, page: data.page, modal: wantsNew ? "new" : undefined, edit: editId || undefined }));
  }

  const closeHref = productsHref({ q: data.query, page: data.page });

  let modal = null;
  if (wantsNew) {
    const options = await getBrandAndCollectionNames();
    modal = (
      <ProductModal
        key="new"
        mode="create"
        initial={EMPTY_PRODUCT_FORM}
        brands={options.brands}
        collections={options.collections}
        closeHref={closeHref}
      />
    );
  } else if (editId) {
    const [product, options] = await Promise.all([
      getProductForForm(editId),
      getBrandAndCollectionNames(),
    ]);
    if (!product) redirect(closeHref);
    modal = (
      <ProductModal
        key={editId}
        mode="edit"
        productId={editId}
        initial={product.values}
        brands={options.brands}
        collections={options.collections}
        closeHref={closeHref}
      />
    );
  }

  return (
    <div className="px-4 pb-10 pt-8 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-[18px] font-medium text-[#1b1b1b]">Manage Your Fragrance Catalogue</h2>
        <Link
          href={productsHref({ q: data.query, page: data.page, modal: "new" })}
          scroll={false}
          className="inline-flex h-[39px] items-center gap-2.5 rounded-xl bg-magenta-deep px-7 text-[14px] text-white transition-[filter] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-magenta-deep"
        >
          <Plus size={18} strokeWidth={1.75} aria-hidden="true" />
          Add Product
        </Link>
      </div>

      <div className="mt-8">
        <ListSearch
          basePath="/products"
          initialQuery={data.query}
          placeholder="Search Product"
          label="Search products"
        />
      </div>

      <div className="mt-12">
        <ProductsTable rows={data.rows} query={data.query} page={data.page} />
        <ListPagination
          basePath="/products"
          page={data.page}
          pageCount={data.pageCount}
          pageSize={PRODUCTS_PAGE_SIZE}
          total={data.total}
          query={data.query}
          noun="products"
        />
      </div>

      {modal}
    </div>
  );
}
