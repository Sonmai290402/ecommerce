import { Suspense } from "react";
import { AuthPanel } from "@/modules/auth/AuthPanel";
async function LoginPanel({ searchParams }: PageProps<"/login">) {
  const { done } = await searchParams;
  return (
    <AuthPanel
      mode="login"
      notice={
        done === "register"
          ? "Đã tạo tài khoản. Mời bạn đăng nhập."
          : done === "reset"
            ? "Đã đổi mật khẩu. Mời bạn đăng nhập lại."
            : undefined
      }
    />
  );
}
export default function Login(props: PageProps<"/login">) {
  return (
    <Suspense fallback={<p>Đang tải…</p>}>
      <LoginPanel {...props} />
    </Suspense>
  );
}
