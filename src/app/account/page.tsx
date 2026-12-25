import Link from "next/link";
import { Suspense } from "react";
import { Form } from "../form";
import { Field } from "../fields";
import { requireAccount } from "../session";
async function Profile() {
  const user = await requireAccount();
  return (
    <section className="account panel">
      <h1>Tài khoản</h1>
      <p>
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
        <Link className="action" href="/admin">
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
      <div className="toolbar">
        <Link href="/forgot-password">Đặt lại mật khẩu</Link>
        <Form path="auth/logout" quiet label="Đăng xuất" />
      </div>
    </section>
  );
}
export default function Page() {
  return (
    <Suspense fallback={<p>Đang tải tài khoản…</p>}>
      <Profile />
    </Suspense>
  );
}
