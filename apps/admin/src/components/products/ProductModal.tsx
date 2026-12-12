"use client";

import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ImageIcon,
  Link2,
  Loader2,
  Trash2,
  Upload,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, type ReactNode } from "react";
import { Modal } from "@/components/ui/Modal";
import {
  GENDER_LABELS,
  GENDER_OPTIONS,
  MAX_PRODUCT_IMAGES,
  MAX_UPLOAD_BYTES,
  SCENT_OPTIONS,
  VOLUME_OPTIONS,
  type FieldErrors,
  type ProductFormValues,
} from "@/lib/product-types";
import { isAllowedImageType, shrinkImage } from "./image-utils";

const CONTROL =
  "h-[52px] w-full rounded-xl border border-transparent bg-white px-4 text-[14px] text-[#1b1b1b] outline-none placeholder:text-[#b5b5b5] focus:border-magenta-deep focus:ring-2 focus:ring-magenta-deep/15 aria-[invalid=true]:border-negative";
const TEXTAREA = `${CONTROL} h-[150px] resize-y py-4 leading-6`;
const SECTION_TITLE = "text-[18px] font-medium text-[#1b1b1b]";

function Field({
  label,
  htmlFor,
  required,
  optional,
  error,
  hint,
  className,
  children,
}: {
  label: string;
  htmlFor: string;
  required?: boolean;
  optional?: boolean;
  error?: string;
  hint?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-2.5 block text-[14px] font-medium text-[#1b1b1b]">
        {label}
        {required ? " *" : null}
        {optional ? <span className="font-normal text-[#71717a]"> (optional)</span> : null}
      </label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} role="alert" className="mt-1.5 text-[12px] text-negative">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-[12px] text-[#71717a]">{hint}</p>
      ) : null}
    </div>
  );
}

function SelectBox({ children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select {...props} className={`${CONTROL} appearance-none pr-11`}>
        {children}
      </select>
      <ChevronDown
        size={16}
        strokeWidth={2.5}
        aria-hidden="true"
        className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#1b1b1b]"
      />
    </div>
  );
}

export function ProductModal({
  mode,
  productId,
  initial,
  brands,
  collections,
  closeHref,
}: {
  mode: "create" | "edit";
  productId?: string;
  initial: ProductFormValues;
  brands: string[];
  collections: string[];
  closeHref: string;
}) {
  const router = useRouter();
  const uid = useId();
  const id = (name: string) => `${uid}-${name}`;
  const fileInput = useRef<HTMLInputElement>(null);

  const [values, setValues] = useState<ProductFormValues>(initial);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [active, setActive] = useState(0);
  const [uploading, setUploading] = useState(0);
  const [imageError, setImageError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [showLink, setShowLink] = useState(false);
  const [linkValue, setLinkValue] = useState("");

  function set<K extends keyof ProductFormValues>(key: K, value: ProductFormValues[K]) {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => (e[key] ? { ...e, [key]: undefined } : e));
  }

  const imageCount = values.images.length;
  const shown = Math.min(active, Math.max(0, imageCount - 1));
  const room = MAX_PRODUCT_IMAGES - imageCount - uploading;

  function appendImage(url: string) {
    setValues((v) =>
      v.images.length >= MAX_PRODUCT_IMAGES ? v : { ...v, images: [...v.images, url] },
    );
    setErrors((e) => (e.images ? { ...e, images: undefined } : e));
  }

  async function uploadFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList);
    if (files.length === 0) return;
    setImageError(null);

    if (room <= 0) {
      setImageError(`You can add up to ${MAX_PRODUCT_IMAGES} images.`);
      return;
    }
    const batch = files.slice(0, room);
    const notes: string[] = [];
    if (files.length > room) notes.push(`Only ${MAX_PRODUCT_IMAGES} images are allowed — extra files were skipped.`);

    setUploading((n) => n + batch.length);
    for (const original of batch) {
      try {
        if (!isAllowedImageType(original)) {
          notes.push(`${original.name}: use a PNG, JPG or GIF.`);
          continue;
        }
        if (original.size > MAX_UPLOAD_BYTES) {
          notes.push(`${original.name}: images can be up to 5MB.`);
          continue;
        }
        const file = await shrinkImage(original);
        const body = new FormData();
        body.append("file", file);
        const res = await fetch("/api/uploads", { method: "POST", body });
        const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
        if (res.status === 413 && !data.error) {
          notes.push(`${original.name}: file is too large to upload.`);
        } else if (!res.ok || !data.url) {
          notes.push(`${original.name}: ${data.error ?? "upload failed."}`);
        } else {
          appendImage(data.url);
        }
      } catch {
        notes.push(`${original.name}: network error — try again.`);
      } finally {
        setUploading((n) => n - 1);
      }
    }
    if (notes.length) setImageError(notes.join(" "));
    if (fileInput.current) fileInput.current.value = "";
  }

  function addLink() {
    const url = linkValue.trim();
    if (!url) return;
    if (!/^https?:\/\//i.test(url)) {
      setImageError("Image links must start with https://");
      return;
    }
    if (values.images.includes(url)) {
      setImageError("That image is already added.");
      return;
    }
    setImageError(null);
    appendImage(url);
    setLinkValue("");
    setShowLink(false);
  }

  function removeImage(index: number) {
    set(
      "images",
      values.images.filter((_, i) => i !== index),
    );
    setActive((a) => Math.max(0, Math.min(a, imageCount - 2)));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (saving || uploading > 0) return;
    setSaving(true);
    setFormError(null);
    setErrors({});
    try {
      const res = await fetch(mode === "create" ? "/api/products" : `/api/products/${productId}`, {
        method: mode === "create" ? "POST" : "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        fieldErrors?: FieldErrors;
      };
      if (!res.ok) {
        if (data.fieldErrors) setErrors(data.fieldErrors);
        setFormError(data.error ?? "Could not save the product.");
        return;
      }
      router.replace(closeHref, { scroll: false });
      router.refresh();
    } catch {
      setFormError("Network error — check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  const fp = (name: keyof ProductFormValues) => ({
    id: id(name),
    "aria-invalid": errors[name] ? (true as const) : undefined,
    "aria-describedby": errors[name] ? `${id(name)}-error` : undefined,
  });

  // Keep a saved value selectable even if it isn't one of the standard options.
  const volumeNumber = Number(values.volumeMl);
  const volumeOptions: number[] = [...VOLUME_OPTIONS];
  if (Number.isInteger(volumeNumber) && volumeNumber > 0 && !volumeOptions.includes(volumeNumber)) {
    volumeOptions.push(volumeNumber);
    volumeOptions.sort((a, b) => a - b);
  }
  const scentOptions: string[] = [...SCENT_OPTIONS];
  if (values.scentProfile && !scentOptions.some((s) => s.toLowerCase() === values.scentProfile.toLowerCase())) {
    scentOptions.push(values.scentProfile);
  }
  const scentValue =
    scentOptions.find((s) => s.toLowerCase() === values.scentProfile.toLowerCase()) ?? "";

  const busy = saving || uploading > 0;

  return (
    <Modal
      title={mode === "create" ? "Add New Product" : "Edit Product"}
      subtitle={
        mode === "create" ? "Add a New Fragrance to Your Collection" : "Update this fragrance in your collection"
      }
      closeHref={closeHref}
    >
      <form onSubmit={submit} noValidate>
        <div className="space-y-12 px-6 pb-8 pt-10 sm:px-12">
          {/* ---------- Images ---------- */}
          <section aria-labelledby={id("images-title")}>
            <h3 id={id("images-title")} className={SECTION_TITLE}>
              Product Images
            </h3>
            <div className="mt-7 grid gap-8 md:grid-cols-2">
              <div>
                <div
                  className={`relative flex h-[300px] items-center justify-center overflow-hidden rounded-2xl border border-dashed bg-white sm:h-[330px] ${
                    errors.images ? "border-negative" : "border-[#3d3d3d]"
                  }`}
                >
                  {imageCount > 0 ? (
                    <>
                      {/* Product images are plain URLs, same as the storefront renders them. */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={values.images[shown]}
                        alt={`Product preview ${shown + 1}`}
                        className="size-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => removeImage(shown)}
                        aria-label="Remove this image"
                        className="absolute right-3 top-3 inline-flex size-9 items-center justify-center rounded-full bg-white/90 text-[#1b1b1b] shadow hover:bg-white hover:text-negative"
                      >
                        <Trash2 size={18} strokeWidth={1.75} />
                      </button>
                      {imageCount > 1 ? (
                        <>
                          <button
                            type="button"
                            onClick={() => setActive((shown - 1 + imageCount) % imageCount)}
                            aria-label="Previous image"
                            className="absolute left-3 top-1/2 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow hover:bg-white"
                          >
                            <ChevronLeft size={20} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setActive((shown + 1) % imageCount)}
                            aria-label="Next image"
                            className="absolute right-3 top-1/2 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow hover:bg-white"
                          >
                            <ChevronRight size={20} />
                          </button>
                        </>
                      ) : null}
                    </>
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-[#1b1b1b]">
                      <ImageIcon size={34} strokeWidth={1.25} aria-hidden="true" />
                      <span className="text-[13px]">Product Preview</span>
                    </div>
                  )}
                </div>
                <p className="mt-4 text-center text-[13px] text-[#1b1b1b]" aria-live="polite">
                  {imageCount > 0 ? `${shown + 1}/${imageCount}` : `0/${MAX_PRODUCT_IMAGES}`}
                </p>
              </div>

              <div className="flex flex-col justify-end md:pb-9">
                <p className="mb-3 text-[13px] font-medium text-[#1b1b1b]">Upload Product Image*</p>
                <label
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragging(false);
                    void uploadFiles(e.dataTransfer.files);
                  }}
                  className={`flex h-[140px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed text-center transition-colors focus-within:ring-2 focus-within:ring-magenta-deep/30 ${
                    dragging ? "border-magenta-deep bg-blush/60" : "border-[#3d3d3d] bg-white hover:bg-blush/30"
                  } ${room <= 0 ? "cursor-not-allowed opacity-60" : ""}`}
                >
                  <input
                    ref={fileInput}
                    type="file"
                    accept="image/png,image/jpeg,image/gif"
                    multiple
                    disabled={room <= 0}
                    onChange={(e) => e.target.files && void uploadFiles(e.target.files)}
                    className="sr-only"
                  />
                  {uploading > 0 ? (
                    <>
                      <Loader2 size={22} className="animate-spin text-magenta-deep" aria-hidden="true" />
                      <span className="text-[13px]">Uploading…</span>
                    </>
                  ) : (
                    <>
                      <Upload size={20} strokeWidth={1.75} aria-hidden="true" />
                      <span className="text-[13px]">Click to Upload</span>
                      <span className="text-[10px] text-[#52525b]">PNG, JPG,GIF up to 5MB</span>
                    </>
                  )}
                </label>

                <div className="mt-3">
                  {showLink ? (
                    <div className="flex gap-2">
                      <input
                        aria-label="Image link"
                        value={linkValue}
                        onChange={(e) => setLinkValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addLink();
                          }
                        }}
                        placeholder="https://…"
                        inputMode="url"
                        className="h-10 min-w-0 flex-1 rounded-lg border border-transparent bg-white px-3 text-[13px] outline-none focus:border-magenta-deep"
                      />
                      <button
                        type="button"
                        onClick={addLink}
                        disabled={room <= 0}
                        className="h-10 rounded-lg bg-white px-4 text-[13px] hover:bg-blush disabled:opacity-50"
                      >
                        Add
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowLink(true)}
                      disabled={room <= 0}
                      className="inline-flex items-center gap-1.5 text-[12px] text-magenta-deep hover:underline disabled:opacity-50"
                    >
                      <Link2 size={14} aria-hidden="true" />
                      Paste an image link instead
                    </button>
                  )}
                </div>
                {errors.images || imageError ? (
                  <p role="alert" className="mt-2 text-[12px] text-negative">
                    {imageError ?? errors.images}
                  </p>
                ) : null}
              </div>
            </div>
          </section>

          {/* ---------- Basic information ---------- */}
          <section aria-labelledby={id("basic-title")}>
            <h3 id={id("basic-title")} className={SECTION_TITLE}>
              Basic Information
            </h3>
            <div className="mt-6 grid gap-x-8 gap-y-6 md:grid-cols-2">
              <Field label="Product Name" htmlFor={id("name")} required error={errors.name}>
                <input
                  {...fp("name")}
                  className={CONTROL}
                  value={values.name}
                  onChange={(e) => set("name", e.target.value)}
                  placeholder="e.g. Qaed Al Fursan"
                  maxLength={120}
                  autoComplete="off"
                />
              </Field>
              <Field label="Brand Name" htmlFor={id("brand")} required error={errors.brand}>
                <input
                  {...fp("brand")}
                  list={id("brands")}
                  className={CONTROL}
                  value={values.brand}
                  onChange={(e) => set("brand", e.target.value)}
                  placeholder="e.g. Lattafa"
                  maxLength={80}
                  autoComplete="off"
                />
                <datalist id={id("brands")}>
                  {brands.map((b) => (
                    <option key={b} value={b} />
                  ))}
                </datalist>
              </Field>
              <Field label="Price (NGN)" htmlFor={id("price")} required error={errors.price}>
                <input
                  {...fp("price")}
                  className={CONTROL}
                  value={values.price}
                  onChange={(e) => set("price", e.target.value)}
                  inputMode="decimal"
                  placeholder="18,000"
                  autoComplete="off"
                />
              </Field>
              <Field label="Volume (ml)" htmlFor={id("volumeMl")} required error={errors.volumeMl}>
                <SelectBox
                  {...fp("volumeMl")}
                  value={values.volumeMl}
                  onChange={(e) => set("volumeMl", e.target.value)}
                >
                  <option value="">Select volume</option>
                  {volumeOptions.map((v) => (
                    <option key={v} value={String(v)}>
                      {v}ml
                    </option>
                  ))}
                </SelectBox>
              </Field>
              <Field label="Stock Quantity" htmlFor={id("stock")} required error={errors.stock}>
                <input
                  {...fp("stock")}
                  className={CONTROL}
                  value={values.stock}
                  onChange={(e) => set("stock", e.target.value)}
                  inputMode="numeric"
                  placeholder="23"
                  autoComplete="off"
                />
              </Field>
              <Field
                label="Description"
                htmlFor={id("description")}
                required
                error={errors.description}
                className="md:col-span-2"
              >
                <textarea
                  {...fp("description")}
                  className={TEXTAREA}
                  value={values.description}
                  onChange={(e) => set("description", e.target.value)}
                  maxLength={5000}
                  placeholder={
                    "• Fruity-Floral Perfume for women\n• Fragrance notes: Sweet fruits on first spray, after few minutes they smell like soft flower and on dry down they give a soft creamy scent"
                  }
                />
              </Field>
            </div>
          </section>

          {/* ---------- Categorization ---------- */}
          <section aria-labelledby={id("cat-title")}>
            <h3 id={id("cat-title")} className={SECTION_TITLE}>
              Categorization
            </h3>
            <div className="mt-6 grid gap-x-8 gap-y-6 md:grid-cols-2">
              <Field label="Gender" htmlFor={id("gender")} required error={errors.gender}>
                <SelectBox
                  {...fp("gender")}
                  value={values.gender}
                  onChange={(e) => set("gender", e.target.value)}
                >
                  <option value="">Select gender</option>
                  {GENDER_OPTIONS.map((g) => (
                    <option key={g} value={g}>
                      {GENDER_LABELS[g]}
                    </option>
                  ))}
                </SelectBox>
              </Field>
              <Field label="Scent Profile" htmlFor={id("scentProfile")} required error={errors.scentProfile}>
                <SelectBox
                  {...fp("scentProfile")}
                  value={scentValue}
                  onChange={(e) => set("scentProfile", e.target.value)}
                >
                  <option value="">Select scent profile</option>
                  {scentOptions.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </SelectBox>
              </Field>
              <Field
                label="Collection"
                htmlFor={id("collection")}
                optional
                error={errors.collection}
                hint="Groups the product on the storefront's Collection page."
              >
                <input
                  {...fp("collection")}
                  list={id("collections")}
                  className={CONTROL}
                  value={values.collection}
                  onChange={(e) => set("collection", e.target.value)}
                  placeholder="e.g. Arabian Oud"
                  maxLength={80}
                  autoComplete="off"
                />
                <datalist id={id("collections")}>
                  {collections.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </Field>
            </div>
          </section>

          {/* ---------- Additional information ---------- */}
          <section aria-labelledby={id("extra-title")}>
            <h3 id={id("extra-title")} className={SECTION_TITLE}>
              Additional Information
            </h3>
            <Field
              label="Description"
              htmlFor={id("additionalInfo")}
              required={mode === "create"}
              error={errors.additionalInfo}
              hint="Shown under “Additional Information” on the product page — one point per line."
              className="mt-6"
            >
              <textarea
                {...fp("additionalInfo")}
                className={TEXTAREA}
                value={values.additionalInfo}
                onChange={(e) => set("additionalInfo", e.target.value)}
                maxLength={5000}
                placeholder={
                  "• Bottle Size: 100ml (3.4 oz)\n• Fragrance notes: Sweet fruits on first spray, after few minutes they smell like soft flower and on dry down they give a soft creamy scent"
                }
              />
            </Field>
          </section>

          <fieldset className="space-y-3.5 rounded-xl bg-[#e4e8f4] px-4 py-4">
            <legend className="sr-only">Storefront badges</legend>
            <label className="flex cursor-pointer items-center gap-4 text-[13px]">
              <input
                type="checkbox"
                checked={values.isBestSeller}
                onChange={(e) => set("isBestSeller", e.target.checked)}
                className="size-[18px] rounded accent-[#111]"
              />
              Mark as Best seller
            </label>
            <label className="flex cursor-pointer items-center gap-4 text-[13px]">
              <input
                type="checkbox"
                checked={values.isNewProduct}
                onChange={(e) => set("isNewProduct", e.target.checked)}
                className="size-[18px] rounded accent-[#111]"
              />
              Mark as New Product
            </label>
          </fieldset>
        </div>

        <div className="sticky bottom-0 flex flex-wrap items-center justify-end gap-x-4 gap-y-3 bg-surface px-6 pb-8 pt-4 sm:px-12">
          {formError ? (
            <p role="alert" className="mr-auto text-[13px] text-negative">
              {formError}
            </p>
          ) : null}
          <button
            type="button"
            onClick={() => router.replace(closeHref, { scroll: false })}
            disabled={saving}
            className="h-[42px] rounded-lg bg-white px-7 text-[13px] text-[#1b1b1b] shadow-[0_1px_2px_rgba(0,0,0,0.05)] hover:bg-blush disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex h-[42px] items-center gap-2 rounded-lg bg-magenta-deep px-7 text-[13px] font-medium text-white transition-[filter] hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {saving ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : null}
            {saving ? "Saving…" : uploading > 0 ? "Uploading…" : mode === "create" ? "Add Product" : "Save Changes"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
