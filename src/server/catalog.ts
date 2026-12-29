import { SIZES } from "../lib/sizes";
import type { Prisma, PrismaClient } from "../generated/prisma/client";
import { normalized, type Filters } from "../lib/catalogFilters";
import { previousImageOrigin } from "../legacy-brand";

export function imageUrl(url: string) {
  const origin = [previousImageOrigin, "https://yolo.invalid/"].find((prefix) =>
    url.startsWith(prefix),
  );
  if (!origin) return url;
  const path = url.slice(origin.length);
  if (path.startsWith("uploads/")) return "/api/v1/" + path;
  if (!path.startsWith("demo/")) return url;
  return "/" + path.replace(/^demo\/(BLK|WHT|WIN)\.svg$/, "demo/$1.webp");
}
export function categoryWithImage<T extends { imageUrl: string }>(row: T) {
  return { ...row, imageUrl: imageUrl(row.imageUrl) };
}

const allowed = { isActive: true, size: { code: { in: [...SIZES] } } };
const published = {
  status: "ACTIVE",
  category: { isActive: true },
  images: { some: {} },
  variants: { some: allowed },
} satisfies Prisma.ProductWhereInput;

const select = {
  id: true,
  name: true,
  slug: true,
  priceVnd: true,
  material: true,
  description: true,
  category: { select: { parent: true, name: true, slug: true } },
  images: {
    select: { url: true, altText: true, colorId: true },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
  },
  variants: {
    where: allowed,
    orderBy: [{ size: { sortOrder: "asc" } }, { sku: "asc" }],
    select: {
      id: true,
      color: { select: { id: true, code: true, name: true, hex: true } },
      size: { select: { code: true, name: true } },
      inventory: { select: { availableQty: true } },
    },
  },
} satisfies Prisma.ProductSelect;

function serialize(row: Prisma.ProductGetPayload<{ select: typeof select }>) {
  return {
    ...row,
    priceVnd: String(row.priceVnd),
    images: row.images.map((image) => ({
      ...image,
      url: imageUrl(image.url),
    })),
    variants: row.variants.map(({ inventory, ...variant }) => ({
      ...variant,
      availableQty: inventory?.availableQty ?? 0,
    })),
  };
}

export type Product = ReturnType<typeof serialize>;

export class CatalogService {
  constructor(private readonly db: PrismaClient) {}

  footerCategories() {
    return this.db.category.findMany({
      where: { isActive: true },
      select: { name: true, slug: true },
      orderBy: [{ name: "asc" }, { slug: "asc" }],
      take: 5,
    });
  }

  async options() {
    const where = {
      variants: { some: { ...allowed, product: published } },
    };
    const [collections, categories, colors, sizes] = await Promise.all([
      this.db.collection.findMany({
        where: { isActive: true },
        select: { name: true, slug: true },
        orderBy: { name: "asc" },
      }),
      this.db.category.findMany({
        where: { isActive: true },
        select: { parent: true, name: true, slug: true, imageUrl: true },
        orderBy: [{ name: "asc" }, { slug: "asc" }],
      }),
      this.db.color.findMany({
        where,
        select: { name: true, code: true, hex: true },
        orderBy: [{ sortOrder: "asc" }, { code: "asc" }],
      }),
      this.db.size.findMany({
        where,
        select: { name: true, code: true },
        orderBy: [{ sortOrder: "asc" }, { code: "asc" }],
      }),
    ]);
    return {
      categories: categories.map(categoryWithImage),
      colors,
      sizes,
      collections,
    };
  }
  async list(page: number, pageSize: number, f: Filters = {}) {
    const where: Prisma.ProductWhereInput = {
      ...published,
      category: { isActive: true, slug: f.category, parent: f.parent },
      collections: f.collection
        ? { some: { collection: { slug: f.collection, isActive: true } } }
        : undefined,
      priceVnd: { gte: f.minPrice, lte: f.maxPrice },
      variants: {
        some: {
          isActive: true,
          color: f.color ? { code: f.color } : undefined,
          size: f.size ? { code: f.size } : allowed.size,
          inventory:
            f.inStock === "true" ? { availableQty: { gt: 0 } } : undefined,
        },
      },
    };
    if (f.q) {
      // So khớp cả khi người mua gõ tiếng Việt không dấu, không cần extension trên Neon.
      const letters =
        "aàáạảãâầấậẩẫăằắặẳẵeèéẹẻẽêềếệểễiìíịỉĩoòóọỏõôồốộổỗơờớợởỡuùúụủũưừứựửữyỳýỵỷỹđ";
      const source = letters + letters.toUpperCase();
      const hits = await this.db.$queryRaw<
        { id: string }[]
      >`SELECT id FROM products WHERE strpos(lower(translate(name,${source},${normalized(source)})),${normalized(f.q)}) > 0`;
      where.id = { in: hits.map((r) => r.id) };
    }
    const order: Prisma.ProductOrderByWithRelationInput =
      f.sort === "price_asc"
        ? { priceVnd: "asc" }
        : f.sort === "price_desc"
          ? { priceVnd: "desc" }
          : { createdAt: "desc" };
    const [rows, total] = await Promise.all([
      this.db.product.findMany({
        where,
        select,
        orderBy: [order, { slug: "asc" }],
        take: pageSize,
        skip: (page - 1) * pageSize,
      }),
      this.db.product.count({ where }),
    ]);
    return { items: rows.map(serialize), page, pageSize, total };
  }

  async find(slug: string) {
    const row = await this.db.product.findFirst({
      where: { ...published, slug },
      select,
    });
    return row ? serialize(row) : null;
  }
}
