// Pure validation for the product form / API body (no DB access), so the same
// rules back the form hints and the server check.
import {
  GENDER_OPTIONS,
  MAX_PRODUCT_IMAGES,
  type FieldErrors,
} from "./product-types";

export type ProductInput = {
  name: string;
  brand: string | null;
  collection: string | null;
  gender: string | null;
  scentProfile: string | null;
  volumeMl: number;
  price: number;
  stock: number;
  description: string;
  additionalInfo: string | null;
  images: string[];
  isBestSeller: boolean;
  isNewProduct: boolean;
};

export type ParseResult =
  | { ok: true; data: ProductInput }
  | { ok: false; errors: FieldErrors };

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function isImageUrl(value: string): boolean {
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function parseProductInput(
  body: unknown,
  mode: "create" | "edit" = "create",
): ParseResult {
  const raw = (body ?? {}) as Record<string, unknown>;
  const errors: FieldErrors = {};

  const name = text(raw.name);
  if (name.length < 2) errors.name = "Enter the product name.";
  else if (name.length > 120) errors.name = "Keep the name under 120 characters.";
  else if (!slugify(name)) errors.name = "Use letters or numbers in the name.";

  const brand = text(raw.brand);
  if (!brand) errors.brand = "Enter the brand name.";
  else if (brand.length > 80) errors.brand = "Keep the brand under 80 characters.";
  else if (brand && !slugify(brand)) errors.brand = "Use letters or numbers in the brand.";

  const collection = text(raw.collection);
  if (collection.length > 80) errors.collection = "Keep the collection under 80 characters.";
  else if (collection && !slugify(collection))
    errors.collection = "Use letters or numbers in the collection.";

  const gender = text(raw.gender);
  if (!gender) errors.gender = "Choose a gender.";
  else if (!(GENDER_OPTIONS as readonly string[]).includes(gender)) {
    errors.gender = "Choose one of the listed options.";
  }

  const scentProfile = text(raw.scentProfile);
  if (!scentProfile) errors.scentProfile = "Choose a scent profile.";
  else if (scentProfile.length > 60) errors.scentProfile = "Keep this under 60 characters.";

  const volumeMl = Number(text(raw.volumeMl));
  if (!Number.isInteger(volumeMl) || volumeMl < 1 || volumeMl > 5000) {
    errors.volumeMl = "Choose the bottle size.";
  }

  // Allow "18,000" as typed; anything else non-numeric still fails below.
  const priceText = text(raw.price).replace(/,/g, "");
  const price = Number(priceText);
  if (!priceText || !Number.isFinite(price) || price <= 0 || price > 99_999_999) {
    errors.price = "Enter a price greater than 0.";
  } else if (Math.round(price * 100) !== price * 100 && Math.abs(Math.round(price * 100) - price * 100) > 1e-6) {
    errors.price = "Use at most 2 decimal places.";
  }

  const stockText = text(raw.stock);
  const stock = Number(stockText);
  if (!stockText || !Number.isInteger(stock) || stock < 0 || stock > 1_000_000) {
    errors.stock = "Enter a whole number, 0 or more.";
  }

  const description = text(raw.description);
  if (!description) errors.description = "Add a short description.";
  else if (description.length > 5000) errors.description = "Keep the description under 5000 characters.";

  // Required when adding; older products have none, so editing them may leave it empty.
  const additionalInfo = text(raw.additionalInfo);
  if (!additionalInfo && mode === "create") errors.additionalInfo = "Add the additional information.";
  else if (additionalInfo.length > 5000) errors.additionalInfo = "Keep this under 5000 characters.";

  const rawImages = Array.isArray(raw.images) ? raw.images : [];
  const images = rawImages.map(text).filter(Boolean);
  if (images.length === 0) {
    errors.images = "Upload at least one product image.";
  } else if (images.length > MAX_PRODUCT_IMAGES) {
    errors.images = `Add at most ${MAX_PRODUCT_IMAGES} images.`;
  } else if (images.some((url) => !isImageUrl(url))) {
    errors.images = "Each image must be an uploaded file or a link starting with https://";
  } else if (new Set(images).size !== images.length) {
    errors.images = "The same image is listed twice.";
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    data: {
      name,
      brand: brand || null,
      collection: collection || null,
      gender: gender || null,
      scentProfile: scentProfile || null,
      volumeMl,
      price: Math.round(price * 100) / 100,
      stock,
      description,
      additionalInfo: additionalInfo || null,
      images,
      isBestSeller: raw.isBestSeller === true,
      isNewProduct: raw.isNewProduct === true,
    },
  };
}
