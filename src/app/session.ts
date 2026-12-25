import { cookies } from "next/headers";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { cookieName } from "@/server/auth";
import { getServices } from "@/server/app.module";

export async function requireAccount() {
  await io();
  const raw = (await cookies()).get(cookieName)?.value;
  if (!raw) redirect("/login");
  const { auth } = await getServices();
  const account = await auth.current(raw);
  if (!account) redirect("/login");
  return account;
}
