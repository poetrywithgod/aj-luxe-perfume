import "server-only";
import { prisma, withDbRetry } from "db";
import { normalizeGender } from "./dashboard-categories";
import { escapeLike } from "./search";
import { slugify, type ProductInput } from "./product-validation";
import {
  PRODUCTS_PAGE_SIZE,
  type ProductFormValues,
  type ProductRow,
  type ProductsPageData,
} from "./product-types";

type NumberLike = { toNumber(): number } | number | string;
const toNumber = (v: NumberLike) =>
  typeof v === "number" ? v : typeof v === "string" ? Number(v) : v.toNumber();

function errorCode(error: unknown): string | undefined {
  return typeof error === "object" && error !== null && "code" in error
    ? String((error as { code: unknown }).code)
    : undefined;
}

export async function getProductsPage(
  query: string,
  requestedPage: number,
): Promise<ProductsPageData> {
  const q = query.trim().slice(0, 100);
  const needle = escapeLike(q);
  const where = q
    ? {
        OR: [
          { name: { contains: needle, mode: "insensitive" as const } },
          { slug: { contains: needle, mode: "insensitive" as const } },
          { scentProfile: { contains: needle, mode: "insensitive" as const } },
          { brand: { name: { contains: needle, mode: "insensitive" as const } } },
          { category: { name: { contains: needle, mode: "insensitive" as const } } },
        ],
      }
    : {};

  const total = await withDbRetry(() => prisma.product.count({ where }));
  const pageCount = Math.max(1, Math.ceil(total / PRODUCTS_PAGE_SIZE));
  const page = Math.min(Math.max(1, Math.floor(requestedPage) || 1), pageCount);

  const products = await withDbRetry(() =>
    prisma.product.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip: (page - 1) * PRODUCTS_PAGE_SIZE,
      take: PRODUCTS_PAGE_SIZE,
      select: {
        id: true,
        name: true,
        slug: true,
        price: true,
        stock: true,
        gender: true,
        scentProfile: true,
        images: true,
        brand: { select: { name: true } },
      },
    }),
  );

  // Ratings only count approved reviews, same as the storefront.
  const ratings = products.length
    ? await withDbRetry(() =>
        prisma.review.groupBy({
          by: ["productId"],
          where: {
            status: "CONFIRMED",
            productId: { in: products.map((p) => p.id) },
          },
          _avg: { rating: true },
          _count: { _all: true },
        }),
      )
    : [];
  const ratingByProduct = new Map(ratings.map((r) => [r.productId, r]));

  const rows: ProductRow[] = products.map((p) => {
    const rating = ratingByProduct.get(p.id);
    const gender = normalizeGender(p.gender);
    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      scentProfile: p.scentProfile,
      brandName: p.brand?.name ?? null,
      categoryLabel: gender === "Unspecified" ? "—" : gender,
      price: toNumber(p.price),
      stock: p.stock,
      image: p.images[0] ?? null,
      rating: rating?._avg.rating != null ? rating._avg.rating : null,
      reviewCount: rating?._count._all ?? 0,
    };
  });

  return { rows, total, page, pageCount, query: q };
}

export async function getProductForForm(
  id: string,
): Promise<{ values: ProductFormValues; slug: string } | null> {
  const p = await withDbRetry(() =>
    prisma.product.findUnique({
      where: { id },
      include: {
        brand: { select: { name: true } },
        category: { select: { name: true } },
      },
    }),
  );
  if (!p) return null;
  return {
    slug: p.slug,
    values: {
      name: p.name,
      brand: p.brand?.name ?? "",
      collection: p.category?.name ?? "",
      gender: p.gender ?? "",
      scentProfile: p.scentProfile ?? "",
      volumeMl: String(p.volumeMl),
      price: String(toNumber(p.price)),
      stock: String(p.stock),
      description: p.description,
      additionalInfo: p.additionalInfo ?? "",
      images: p.images.length ? p.images : [""],
      isBestSeller: p.isBestSeller,
      isNewProduct: p.isNewProduct,
    },
  };
}

export async function getBrandAndCollectionNames() {
  const [brands, collections] = await Promise.all([
    withDbRetry(() => prisma.brand.findMany({ select: { name: true }, orderBy: { name: "asc" } })),
    withDbRetry(() => prisma.category.findMany({ select: { name: true }, orderBy: { name: "asc" } })),
  ]);
  return {
    brands: brands.map((b) => b.name),
    collections: collections.map((c) => c.name),
  };
}

async function resolveBrandId(name: string | null): Promise<string | null> {
  if (!name) return null;
  const slug = slugify(name);
  const brand = await withDbRetry(() =>
    prisma.brand.upsert({ where: { slug }, update: {}, create: { name, slug }, select: { id: true } }),
  );
  return brand.id;
}

async function resolveCategoryId(name: string | null): Promise<string | null> {
  if (!name) return null;
  const slug = slugify(name);
  const category = await withDbRetry(() =>
    prisma.category.upsert({ where: { slug }, update: {}, create: { name, slug }, select: { id: true } }),
  );
  return category.id;
}

function productData(input: ProductInput, brandId: string | null, categoryId: string | null) {
  return {
    name: input.name,
    description: input.description,
    additionalInfo: input.additionalInfo,
    price: input.price.toFixed(2),
    volumeMl: input.volumeMl,
    stock: input.stock,
    scentProfile: input.scentProfile,
    gender: input.gender,
    images: input.images,
    isBestSeller: input.isBestSeller,
    isNewProduct: input.isNewProduct,
    brandId,
    categoryId,
  };
}

export async function createProduct(input: ProductInput): Promise<{ id: string; slug: string }> {
  const [brandId, categoryId] = await Promise.all([
    resolveBrandId(input.brand),
    resolveCategoryId(input.collection),
  ]);
  const base = slugify(input.name);

  // Slugs are unique and used in storefront URLs; add -2, -3… on a clash.
  for (let attempt = 1; attempt <= 25; attempt++) {
    const slug = attempt === 1 ? base : `${base}-${attempt}`;
    try {
      return await withDbRetry(() =>
        prisma.product.create({
          data: { ...productData(input, brandId, categoryId), slug },
          select: { id: true, slug: true },
        }),
      );
    } catch (error) {
      if (errorCode(error) !== "P2002") throw error;
    }
  }
  throw new Error("Could not generate a unique product link");
}

/** Returns false when the product no longer exists. */
export async function updateProduct(id: string, input: ProductInput): Promise<boolean> {
  const [brandId, categoryId] = await Promise.all([
    resolveBrandId(input.brand),
    resolveCategoryId(input.collection),
  ]);
  try {
    await withDbRetry(() =>
      prisma.product.update({
        where: { id },
        data: productData(input, brandId, categoryId),
        select: { id: true },
      }),
    );
    return true;
  } catch (error) {
    if (errorCode(error) === "P2025") return false;
    throw error;
  }
}

export type DeleteResult =
  | { ok: true }
  | { ok: false; reason: "not_found" }
  | { ok: false; reason: "has_orders"; orderCount: number };

/**
 * Products that appear on past orders can't be deleted — that would break
 * order history and revenue figures. Everything else is removed together with
 * its (never-purchased) reviews.
 */
export async function deleteProduct(id: string): Promise<DeleteResult> {
  return withDbRetry(() =>
    prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({ where: { id }, select: { id: true } });
      if (!product) return { ok: false, reason: "not_found" } as const;

      const orderCount = await tx.orderItem.count({ where: { productId: id } });
      if (orderCount > 0) return { ok: false, reason: "has_orders", orderCount } as const;

      await tx.review.deleteMany({ where: { productId: id } });
      await tx.product.delete({ where: { id } });
      return { ok: true } as const;
    }),
  );
}
