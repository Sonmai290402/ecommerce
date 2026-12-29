import { filters, filterPreview, type Filters } from "@/lib/catalogFilters";
import { price } from "@/lib/format";
import { previewProducts } from "../preview";
import type { Options } from "./useCatalog";

export const pageSize = 8;

export type Changes = Partial<Record<keyof Filters | "page", string>>;

export function updated(query: URLSearchParams, changes: Changes) {
  const next = new URLSearchParams(query);
  next.delete("page");
  for (const [key, value] of Object.entries(changes)) {
    if (value) next.set(key, value);
    else next.delete(key);
  }
  return next;
}

export function href(query: URLSearchParams) {
  return "/products" + (query.size ? "?" + query : "");
}

// Đọc URL mới nhất để không mất thay đổi khi người dùng chọn liên tiếp.
export function applyChanges(changes: Changes) {
  const query = new URLSearchParams(window.location.search);
  const next = href(updated(query, changes));
  if (next !== window.location.pathname + window.location.search)
    window.history.pushState(null, "", next);
}

export function activeFilters(query: URLSearchParams, options: Options) {
  const chips: { key: keyof Filters; label: string }[] = [];
  function add(key: keyof Filters, prefix: string, display?: string) {
    const raw = query.get(key);
    if (raw) chips.push({ key, label: prefix + (display ?? raw) });
  }
  if (!query.get("category")) add("parent", "");
  add(
    "collection",
    "Bộ sưu tập: ",
    options.collections.find((c) => c.slug === query.get("collection"))?.name,
  );
  add("q", "Từ khóa: ");
  add(
    "category",
    "Danh mục: ",
    options.categories.find((c) => c.slug === query.get("category"))?.name,
  );
  add(
    "size",
    "Kích cỡ: ",
    options.sizes.find((s) => s.code === query.get("size")?.toUpperCase())
      ?.name,
  );
  add(
    "color",
    "Màu sắc: ",
    options.colors.find((c) => c.code === query.get("color")?.toUpperCase())
      ?.name,
  );
  for (const key of ["minPrice", "maxPrice"] as const) {
    const raw = query.get(key);
    if (raw)
      add(
        key,
        key === "minPrice" ? "Từ " : "Đến ",
        /^\d{1,15}$/.test(raw) ? price(raw) : raw,
      );
  }
  if (query.get("inStock") === "true") add("inStock", "", "Còn hàng");
  return chips;
}

export function previewListing(query: URLSearchParams) {
  const parsed = filters.safeParse(
    Object.fromEntries([...query].filter(([, v]) => v !== "")),
  );
  const page = Number(query.get("page") ?? 1);
  if (!parsed.success || !Number.isInteger(page) || page < 1 || page > 1000000)
    return { error: "Kiểm tra lại trang, khoảng giá và điều kiện lọc." };
  const products = filterPreview(previewProducts, parsed.data);
  const start = (page - 1) * pageSize;
  return {
    data: {
      items: products.slice(start, start + pageSize),
      page,
      pageSize,
      total: products.length,
    },
  };
}
