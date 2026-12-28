import { redirect } from "next/navigation";
import type { AdminTab } from "@/components/layout/AdminLayout";
import { requireAccount } from "@/server/session";
import { getServices } from "@/server/app.module";

export async function requireWorkspace(tab: AdminTab) {
  const user = await requireAccount();
  if (user.role === "CUSTOMER") redirect("/account");
  if (user.role === "STAFF" && tab !== "orders") redirect("/admin/orders");
  const { admin } = await getServices();
  return { admin, user, tab };
}

export const pageNo = (n?: string | string[]) =>
  typeof n === "string" && /^\d{1,6}$/.test(n) && Number(n) > 0 ? Number(n) : 1;
