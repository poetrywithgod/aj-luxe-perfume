// Builds /products URLs. The Add/Edit modal is part of the URL (?modal=new or
// ?edit=<id>) so it survives refresh, works with the back button, and closing
// it returns to the same search/page.
export function productsHref(opts: {
  q?: string;
  page?: number;
  modal?: "new";
  edit?: string;
} = {}): string {
  const params = new URLSearchParams();
  if (opts.q) params.set("q", opts.q);
  if (opts.page && opts.page > 1) params.set("page", String(opts.page));
  if (opts.modal) params.set("modal", opts.modal);
  if (opts.edit) params.set("edit", opts.edit);
  const qs = params.toString();
  return qs ? `/products?${qs}` : "/products";
}
