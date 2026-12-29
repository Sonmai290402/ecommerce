import type { CatalogService, Product } from "./catalog";
import { sampleCategory, samples } from "./sample-products";
import { filterPreview } from "../lib/catalogFilters";

// Mã ổn định để liên kết ảnh và biến thể trong phiên xem thử chỉ đọc.
function previewId(index: number) {
  return "00000000-0000-4000-8000-" + String(index).padStart(12, "0");
}

const products: Product[] = samples.map(({ variants, ...data }, index) => {
  const id = previewId(index + 1);
  const choices = variants.map((variant, i) => ({
    id: previewId((index + 1) * 100 + i),
    sku: variant.sku,
    color: {
      id: previewId(1000 + i + index * 100),
      code: variant.color,
      name: variant.name,
      hex: variant.hex,
    },
    size: { code: variant.size, name: variant.size },
    availableQty: variant.qty,
  }));
  return {
    ...data,
    id,
    category: sampleCategory,
    priceVnd: String(data.priceVnd),
    variants: choices,
    images: choices.map(({ color }) => ({
      url: "/demo/" + color.code + ".webp",
      colorId: color.id,
      altText: data.name + " màu " + color.name.toLowerCase(),
    })),
  };
});

export const previewCatalog: Pick<CatalogService, "list" | "find" | "options"> =
  {
    async options() {
      const variants = products.flatMap((p) => p.variants);
      return {
        collections: [],
        categories: [sampleCategory],
        colors: variants.map((v) => v.color),
        sizes: Array.from(
          new Map(variants.map((v) => [v.size.code, v.size])).values(),
        ),
      };
    },
    async list(page, pageSize, f = {}) {
      const filtered = filterPreview(products, f);
      const start = (page - 1) * pageSize;
      return {
        items: filtered.slice(start, start + pageSize),
        page,
        pageSize,
        total: filtered.length,
      };
    },
    async find(slug) {
      return products.find((product) => product.slug === slug) ?? null;
    },
  };
