import Link from "next/link";
import { Form } from "./form";
import { Field } from "./fields";
const titles = {
  login: "Đăng nhập",
  register: "Tạo tài khoản",
  "forgot-password": "Quên mật khẩu",
  "reset-password": "Đặt lại mật khẩu",
};
export function AuthPanel({
  mode,
  notice,
}: {
  mode: keyof typeof titles;
  notice?: string;
}) {
  const login = mode === "login",
    reset = mode === "reset-password",
    forgot = mode === "forgot-password";
  return (
    <section className="account panel">
      <h1>{titles[mode]}</h1>
      {notice && (
        <p className="feedback" role="status">
          {notice}
        </p>
      )}
      {forgot && (
        <p>
          Nhập email đã đăng ký để nhận liên kết đặt lại mật khẩu. Liên kết có
          hiệu lực trong 15 phút.
        </p>
      )}
      <Form
        path={"auth/" + mode}
        label={
          forgot ? "Gửi hướng dẫn" : reset ? "Lưu mật khẩu mới" : titles[mode]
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
      <div className="toolbar">
        {login ? (
          <>
            <Link href="/forgot-password">Quên mật khẩu?</Link>
            <Link href="/register">Tạo tài khoản</Link>
          </>
        ) : (
          <Link href="/login">← Quay lại đăng nhập</Link>
        )}
      </div>
    </section>
  );
}
