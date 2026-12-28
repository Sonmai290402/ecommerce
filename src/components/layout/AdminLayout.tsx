import type { ReactNode } from "react";
import Link from "next/link";
import { Form } from "@/components/forms/Form";
import type { Account } from "@/server/auth";

const tabs = {
  products: "Sản phẩm",
  categories: "Danh mục",
  inventory: "Kho hàng",
  orders: "Đơn hàng",
};

export type AdminTab = keyof typeof tabs;

export default function AdminLayout({
  user,
  tab,
  children,
}: {
  user: Account;
  tab: AdminTab;
  children: ReactNode;
}) {
  return (
    <div className="grid grid-cols-1 items-start gap-[clamp(18px,3vw,42px)] wrap-anywhere sidebar:grid-cols-[204px_minmax(0,1fr)]">
      <aside className="grid min-w-0 grid-cols-2 gap-[3px] rounded-xl border border-line bg-[#fafafa] p-[5px] text-center xs:max-sidebar:flex xs:max-sidebar:flex-wrap xs:text-left sidebar:mb-5 sidebar:grid-cols-1 sidebar:gap-1.5 sidebar:p-3">
        <div className="mb-1.5 hidden gap-[3px] border-b border-[#eee] px-3.5 py-2.5 text-[15px] sidebar:grid">
          <b>{user.fullName}</b>
          <small className="text-[14px] text-[#666]">
            {user.role === "ADMIN" ? "Quản trị viên" : "Nhân viên"}
          </small>
        </div>
        {Object.entries(tabs)
          .filter(([k]) => user.role === "ADMIN" || k === "orders")
          .map(([k, title]) => (
            <Link
              className="rounded-lg p-2.5 text-[14px] hover:text-primary aria-[current=page]:bg-[#f9e9ec] aria-[current=page]:font-bold aria-[current=page]:text-accent sidebar:px-3.5 sidebar:text-[15px]"
              key={k}
              aria-current={k === tab ? "page" : undefined}
              href={"/admin/" + k}
            >
              {title}
            </Link>
          ))}
        <Form
          className="hidden p-1.5 sidebar:grid"
          path="auth/logout"
          label="Đăng xuất"
          quiet
        />
      </aside>
      <div>{children}</div>
    </div>
  );
}
