import type { Product } from "@/server/catalog";

export function images(p: Product, id: string) {
  const photos = p.images.filter((i) => i.colorId === id);
  const general = p.images.filter((i) => !i.colorId);
  return photos.length || general.length ? [...photos, ...general] : [];
}

export function initialColor(item: Product, requested?: string) {
  return (
    item.variants.find((v) => v.color.code === requested)?.color.code ??
    item.variants[0].color.code
  );
}
