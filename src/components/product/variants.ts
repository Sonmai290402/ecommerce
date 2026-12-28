import type { Product } from "@/server/catalog";

export function images(p: Product, id: string) {
  return p.images.filter((i) => i.colorId === id);
}

export function initialColor(item: Product, requested?: string) {
  return (
    item.variants.find((v) => v.color.code === requested)?.color.code ??
    item.variants[0].color.code
  );
}
