import type { ReactNode } from "react";
import Link from "next/link";
import { UserRound, ClipboardList } from "lucide-react";
import type { Account } from "@/server/auth";
import { Form } from "@/components/forms/Form";
import { Trail } from "../Orders/Shared";
import { storefront } from "../storefront";

export function AccountShell({
  user,
  children,
  code,
  profile = false,
}: {
  user: Account;
  children: ReactNode;
  code?: string;
  profile?: boolean;
}) {
  const names = user.fullName.trim().split(/\s+/);
  const initials = (
    names[0][0] + (names.length > 1 ? names[names.length - 1][0] : "")
  ).toUpperCase();
  return (
    <div className={storefront}>
      <Trail
        parent={code ? "Đơn hàng của tôi" : "Tài khoản"}
        href={code ? "/account/orders" : "/account"}
        current={code ?? (profile ? "Thông tin cá nhân" : "Đơn hàng của tôi")}
      />
      <div className="grid items-start gap-6 laptop:grid-cols-[252px_minmax(0,1fr)] laptop:gap-8">
        <aside
          aria-label="Menu tài khoản"
          className={
            "min-w-0 laptop:rounded-lg laptop:border laptop:border-border laptop:p-4 " +
            (code ? "max-laptop:hidden" : "")
          }
        >
          <div className="mb-4 flex items-center gap-3 border-b border-border pb-4 max-laptop:hidden">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary-soft font-bold text-primary">
              {initials}
            </span>
            <div>
              <div className="font-semibold">{user.fullName}</div>
              <div className="text-xs text-muted-foreground">{user.email}</div>
            </div>
          </div>
          <nav className="flex gap-1 overflow-x-auto [scrollbar-width:none] text-xs tablet:text-sm laptop:flex-col">
            {[
              {
                name: "Thông tin cá nhân",
                href: "/account",
                icon: UserRound,
                active: profile,
              },
              {
                name: "Đơn hàng của tôi",
                href: "/account/orders",
                icon: ClipboardList,
                active: !profile,
              },
            ].map(({ href, name, icon: Icon, active }) => (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={
                  "flex min-h-11 shrink-0 items-center gap-2 rounded-md px-2 tablet:px-3 font-medium hover:text-primary " +
                  (active
                    ? "bg-primary-soft text-primary"
                    : "max-laptop:bg-muted")
                }
              >
                <Icon className="size-4 max-laptop:hidden" />
                {name}
              </Link>
            ))}
            <Form
              path="auth/logout"
              quiet
              label="Đăng xuất"
              className="flex shrink-0 laptop:mt-2 laptop:border-t laptop:border-border laptop:pt-2 [&_button]:justify-start [&_button]:border-0 [&_button]:px-2 tablet:[&_button]:px-3 [&_button]:font-medium [&_button]:whitespace-nowrap max-laptop:[&_button]:bg-muted max-laptop:[&_button]:text-xs"
            />
          </nav>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
