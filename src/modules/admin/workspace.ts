import { redirect } from "next/navigation";
import { cache } from "react";
import { requireAccount } from "@/server/session";
import { getServices } from "@/server/app.module";

const currentUser = cache(requireAccount);
export type AdminTab =
  | "collections"
  | "colors"
  | "overview"
  | "products"
  | "categories"
  | "inventory"
  | "orders";

export async function requireWorkspace(tab?: AdminTab) {
  const user = await currentUser();
  if (user.role === "CUSTOMER") redirect("/account");
  if (user.role === "STAFF" && tab && tab !== "orders")
    redirect("/admin/orders");
  const { admin } = await getServices();
  return { admin, user, tab };
}

export const pageNo = (n?: string | string[]) =>
  typeof n === "string" && /^\d{1,6}$/.test(n) && Number(n) > 0 ? Number(n) : 1;
