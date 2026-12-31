import { MAX_STOCK } from "@/lib/inventory";
import type { AdminService } from "@/server/admin";
export type Options = Awaited<ReturnType<AdminService["options"]>>;
export type Product = Awaited<ReturnType<AdminService["detail"]>>;
export type Photo = {
  id?: string;
  file?: File;
  url: string;
  altText: string;
  colorId: string | null;
};
// Chỉ sắp lại các vị trí của màu đang chọn. Ảnh đầu tiên là ảnh chính.
export function movePhoto(
  photos: Photo[],
  visible: number[],
  from: number,
  to: number,
) {
  const album = visible.map((i) => photos[i]);
  const [selected] = album.splice(from, 1);
  album.splice(to, 0, selected);
  const next = [...photos];
  visible.forEach((index, position) => {
    next[index] = album[position];
  });
  return next;
}

export type Variant = Pick<
  Product["variants"][number],
  "colorId" | "sizeId" | "isActive"
> & {
  quantity: string;
  initialStock?: { quantity: number; revision: string };
};

export function validQuantity(row: Variant) {
  return /^\d+$/.test(row.quantity) && Number(row.quantity) <= MAX_STOCK;
}

export function changesStock(row: Variant) {
  return (
    row.initialStock !== undefined &&
    Number(row.quantity) !== row.initialStock.quantity
  );
}

export function codePrefix(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toUpperCase()
    .replaceAll("Đ", "D")
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
