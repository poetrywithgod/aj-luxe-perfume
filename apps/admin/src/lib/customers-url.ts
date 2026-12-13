// Builds /customers URLs; the profile modal is part of the URL (?view=<customer id>).
export function customersHref(opts: { q?: string; page?: number; view?: string } = {}): string {
  const params = new URLSearchParams();
  if (opts.q) params.set("q", opts.q);
  if (opts.page && opts.page > 1) params.set("page", String(opts.page));
  if (opts.view) params.set("view", opts.view);
  const qs = params.toString();
  return qs ? `/customers?${qs}` : "/customers";
}
