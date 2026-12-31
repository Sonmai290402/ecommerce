import { cookies } from "next/headers";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { cookieName } from "@/server/auth";
import { previousCookie } from "@/legacy-brand";
import { getServices } from "@/server/app.module";

export async function requireAccount(login = "/login") {
  await io();
  const jar = await cookies();
  const raw = jar.get(cookieName)?.value ?? jar.get(previousCookie)?.value;
  if (!raw) redirect(login);
  const { auth } = await getServices();
  const account = await auth.current(raw);
  if (!account) redirect(login);
  return account;
}
export async function requireCustomer(next: "cart" | "orders") {
  const account = await requireAccount("/login?next=" + next);
  if (account.role !== "CUSTOMER") redirect("/account");
  return account;
}
