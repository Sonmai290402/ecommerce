import { SIZES } from "./sizes";
import { z } from "zod";
import type { Product } from "@/server/catalog";

const code = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9][A-Z0-9._-]{0,63}$/)
  .optional();
const price = z
  .string()
  .regex(/^\d{1,15}$/)
  .transform(BigInt)
  .optional();
export const filters = z
  .object({
    q: z.string().trim().max(120).optional(),
    parent: z.enum(["NAM", "NỮ"]).optional(),
    collection: z
      .string()
      .max(160)
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
      .optional(),
    category: z
      .string()
      .max(160)
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
      .optional(),
    color: code,
    size: z.string().trim().toUpperCase().pipe(z.enum(SIZES)).optional(),
    minPrice: price,
    maxPrice: price,
    inStock: z.enum(["true", "false"]).optional(),
    sort: z.enum(["newest", "price_asc", "price_desc"]).optional(),
  })
  .refine(
    (v) =>
      v.minPrice === undefined ||
      v.maxPrice === undefined ||
      v.minPrice <= v.maxPrice,
  );
export type Filters = z.infer<typeof filters>;
export function normalized(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replaceAll("đ", "d")
    .trim();
}
export function filterPreview(products: Product[], f: Filters) {
  const items = products.filter(
    (p) =>
      (!f.q || normalized(p.name).includes(normalized(f.q))) &&
      !f.collection &&
      (!f.parent || f.parent === p.category.parent) &&
      (!f.category || f.category === p.category.slug) &&
      (f.minPrice === undefined || BigInt(p.priceVnd) >= f.minPrice) &&
      (f.maxPrice === undefined || BigInt(p.priceVnd) <= f.maxPrice) &&
      p.variants.some(
        (v) =>
          (!f.color || v.color.code === f.color) &&
          (!f.size || v.size.code === f.size) &&
          (f.inStock !== "true" || v.availableQty > 0),
      ),
  );
  if (f.sort === "price_asc" || f.sort === "price_desc")
    items.sort(
      (a, b) =>
        Number(BigInt(a.priceVnd) - BigInt(b.priceVnd)) *
        (f.sort === "price_asc" ? 1 : -1),
    );
  return items;
}
