import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import { Suspense } from "react";
import { Form } from "@/components/forms/Form";
import { Field } from "@/components/forms/Fields";
import { requireAccount } from "@/server/session";
import {
  accountPanel,
  accountHeading,
  accountLinks,
} from "@/components/forms/styles";
async function Profile() {
  const user = await requireAccount();
  return (
    <section className={accountPanel}>
      <h1 className={accountHeading}>Tài khoản</h1>
      <p className="text-[14px] text-muted-foreground">
        {user.email} ·{" "}
        {
          {
            ADMIN: "Quản trị viên",
            STAFF: "Nhân viên",
            CUSTOMER: "Khách hàng",
          }[user.role]
        }
      </p>
      {user.role !== "CUSTOMER" && (
        <Link className="mt-4 block font-semibold text-accent" href="/admin">
          {user.role === "ADMIN" ? "Quản trị cửa hàng" : "Xem đơn hàng"} →
        </Link>
      )}
      <Form path="me" patch label="Lưu thông tin">
        <Field
          title="Họ và tên"
          name="fullName"
          defaultValue={user.fullName}
          autoComplete="name"
        />
        <Field
          title="Điện thoại"
          name="phone"
          type="tel"
          defaultValue={user.phone ?? ""}
          autoComplete="tel"
        />
      </Form>
      <div className={accountLinks}>
        <Link href="/forgot-password">Đặt lại mật khẩu</Link>
        <Form path="auth/logout" quiet label="Đăng xuất" />
      </div>
    </section>
  );
}
export default function Account() {
  return (
    <Suspense fallback={<Skeleton className="mx-auto h-80 max-w-xl" />}>
      <Profile />
    </Suspense>
  );
}
