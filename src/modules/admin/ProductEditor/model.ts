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
export type Variant = Pick<
  Product["variants"][number],
  "sku" | "colorId" | "sizeId" | "isActive"
> & { stock?: number };
export function slugify(text: string) {
  return text
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll("đ", "d")
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 160)
    .replace(/^-|-$/g, "");
}
export const codePattern = "[a-zA-Z0-9][a-zA-Z0-9._\\-]{0,63}";
