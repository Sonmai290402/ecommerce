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
export function codePrefix(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toUpperCase()
    .replaceAll("Đ", "D")
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
export const codePattern = "[a-zA-Z0-9][a-zA-Z0-9._\\-]{0,63}";
