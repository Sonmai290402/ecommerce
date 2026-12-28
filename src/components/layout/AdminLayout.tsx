import type { ReactNode } from "react";
import { requireWorkspace } from "@/modules/admin/workspace";
import AdminShell from "./AdminShell";

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { user } = await requireWorkspace();
  return (
    <AdminShell name={user.fullName} admin={user.role === "ADMIN"}>
      {children}
    </AdminShell>
  );
}
