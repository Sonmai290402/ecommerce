import { CartNotice } from "./CartNotice";
import { SuccessNotice } from "@/components/notifications";
import Link from "next/link";
import { Form } from "@/components/forms/Form";
import { Field } from "@/components/forms/Fields";
import {
  accountPanel,
  accountHeading,
  accountLinks,
} from "@/components/forms/styles";
const titles = {
  login: "Đăng nhập",
  register: "Tạo tài khoản",
  "forgot-password": "Quên mật khẩu",
  "reset-password": "Đặt lại mật khẩu",
};
export function AuthPanel({
  mode,
  notice,
  fromCart,
}: {
  mode: keyof typeof titles;
  notice?: string;
  fromCart?: boolean;
}) {
  const login = mode === "login",
    reset = mode === "reset-password",
    forgot = mode === "forgot-password";
  return (
    <section className={accountPanel}>
      {fromCart && <CartNotice />}
      <h1
        className={
          fromCart
            ? "mb-2 text-[26px] leading-tight font-bold tracking-tight"
            : accountHeading
        }
      >
        {fromCart ? "Đăng nhập để đặt hàng" : titles[mode]}
      </h1>
      {fromCart && (
        <p className="text-sm text-muted-foreground">
          Đăng nhập tài khoản YOLO để lưu thông tin giao hàng và theo dõi đơn
          hàng dễ dàng.
        </p>
      )}
      {notice && <SuccessNotice text={notice} />}
      {forgot && (
        <p className="text-[14px] text-muted-foreground">
          Nhập email đã đăng ký để nhận liên kết đặt lại mật khẩu. Liên kết có
          hiệu lực trong 15 phút.
        </p>
      )}
      <Form
        path={"auth/" + mode}
        label={
          fromCart
            ? "Đăng nhập và quay lại giỏ hàng"
            : forgot
              ? "Gửi hướng dẫn"
              : reset
                ? "Lưu mật khẩu mới"
                : titles[mode]
        }
      >
        {mode === "register" && (
          <Field
            title="Họ và tên"
            name="fullName"
            autoComplete="name"
            maxLength={100}
          />
        )}
        {!reset && (
          <Field title="Email" type="email" name="email" autoComplete="email" />
        )}
        {!forgot && (
          <Field
            title={
              login
                ? "Mật khẩu"
                : (reset ? "Mật khẩu mới" : "Mật khẩu") + " (10–128 ký tự)"
            }
            name="password"
            type="password"
            autoComplete={login ? "current-password" : "new-password"}
            maxLength={128}
          />
        )}
      </Form>
      <div className={accountLinks}>
        {login ? (
          <>
            <Link href="/forgot-password">Quên mật khẩu?</Link>
            <Link href="/register">Tạo tài khoản</Link>
          </>
        ) : (
          <Link href="/login">← Quay lại đăng nhập</Link>
        )}
      </div>
      {fromCart && (
        <Link
          className="mt-6 block text-center text-sm text-muted-foreground hover:text-primary"
          href="/cart"
        >
          ← Quay lại giỏ hàng
        </Link>
      )}
    </section>
  );
}
