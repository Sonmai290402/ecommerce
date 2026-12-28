import { redirect } from "next/navigation";
import { requireAccount } from "@/server/session";

export default async function Admin() {
  const user = await requireAccount();
  if (user.role === "CUSTOMER") redirect("/account");
  return redirect(user.role === "STAFF" ? "/admin/orders" : "/admin/products");
}
