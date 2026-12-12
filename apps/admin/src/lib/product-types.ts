// Types and constants shared by the Products list, form and API routes.
// No server-only imports here so client components can use it too.

// Stored values match the storefront's filters; labels are what the admin sees.
export const GENDER_OPTIONS = ["Men", "Women", "Children", "Unisex"] as const;
export type GenderOption = (typeof GENDER_OPTIONS)[number];
export const GENDER_LABELS: Record<GenderOption, string> = {
  Men: "Male",
  Women: "Female",
  Children: "Children",
  Unisex: "Unisex",
};

// Words chosen so each one lands in the matching dashboard "fragrance family".
export const SCENT_OPTIONS = [
  "Floral",
  "Fruity",
  "Citrus",
  "Fresh",
  "Aquatic",
  "Woody",
  "Oud",
  "Oriental",
  "Amber",
  "Musk",
  "Spicy",
  "Vanilla",
  "Gourmand",
] as const;

export const VOLUME_OPTIONS = [15, 25, 30, 50, 75, 100, 120, 125, 150, 200] as const;

export const PRODUCTS_PAGE_SIZE = 8;
export const MAX_PRODUCT_IMAGES = 3;
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export type ProductRow = {
  id: string;
  name: string;
  slug: string;
  scentProfile: string | null;
  brandName: string | null;
  /** Gender label as the design's "Category" column shows it (Male, Female…). */
  categoryLabel: string;
  price: number;
  stock: number;
  image: string | null;
  /** Average of approved reviews, or null when there are none. */
  rating: number | null;
  reviewCount: number;
};

export type ProductsPageData = {
  rows: ProductRow[];
  total: number;
  page: number;
  pageCount: number;
  query: string;
};

/** What the Add/Edit form works with (all strings so inputs stay controlled). */
export type ProductFormValues = {
  name: string;
  brand: string;
  collection: string;
  gender: string;
  scentProfile: string;
  volumeMl: string;
  price: string;
  stock: string;
  description: string;
  additionalInfo: string;
  images: string[];
  isBestSeller: boolean;
  isNewProduct: boolean;
};

export const EMPTY_PRODUCT_FORM: ProductFormValues = {
  name: "",
  brand: "",
  collection: "",
  gender: "",
  scentProfile: "",
  volumeMl: "",
  price: "",
  stock: "0",
  description: "",
  additionalInfo: "",
  images: [],
  isBestSeller: false,
  isNewProduct: false,
};

export type FieldErrors = Partial<Record<keyof ProductFormValues, string>>;
