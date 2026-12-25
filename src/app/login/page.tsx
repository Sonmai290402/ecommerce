import { Suspense } from "react";
import { AuthPanel } from "../auth-panel";
async function Login({ searchParams }: PageProps<"/login">) {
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
export default function Page(props: PageProps<"/login">) {
  return (
    <Suspense fallback={<p>Đang tải…</p>}>
      <Login {...props} />
    </Suspense>
  );
}
