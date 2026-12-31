"use client";

import { Button } from "@/components/ui/button";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  Search,
  UserRound,
  ShoppingBag,
  ArrowUpRight,
} from "lucide-react";
import { useBasket } from "@/components/providers/BasketProvider";

export function Header() {
  const { cart, internal } = useBasket();
  const count = cart?.items.reduce((n, i) => n + i.quantity, 0) ?? 0;
  const path = usePathname();
  const back =
    path === "/checkout"
      ? "/cart"
      : path === "/account/orders"
        ? "/account"
        : path.startsWith("/account/orders/")
          ? "/account/orders"
          : null;
  return (
    <header className="border-b border-border font-store [&_svg]:shrink-0 [&_svg]:stroke-[1.65]">
      {back && (
        <nav
          className="mx-auto flex min-h-16 w-[calc(100%-2rem)] items-center gap-4 tablet:hidden"
          aria-label="Điều hướng đơn hàng"
        >
          <Button variant="plain" size="icon" asChild>
            <Link href={back} aria-label="Quay lại">
              <ArrowLeft className="size-5" />
            </Link>
          </Button>
          <Link
            className="mr-auto text-2xl font-black tracking-tight text-primary"
            href="/"
          >
            YOLO
          </Link>
          {path === "/checkout" ? (
            <span className="text-sm text-muted-foreground">
              Thanh toán COD
            </span>
          ) : (
            <Link
              className="flex items-center gap-1"
              href="/cart"
              aria-label={"Giỏ hàng, " + count + " sản phẩm"}
            >
              <ShoppingBag className="size-5" />
              <b className="rounded-full bg-primary px-1.5 text-xs text-primary-foreground">
                {count}
              </b>
            </Link>
          )}
        </nav>
      )}
      <nav
        className={
          (back ? "max-tablet:hidden " : "") +
          "mx-auto w-[calc(100%-2rem)] max-w-7xl flex min-h-21 items-center gap-x-4 gap-y-1 text-[14px] font-medium max-tablet:flex-wrap max-tablet:pt-1.5 max-tablet:pb-3 laptop:gap-5 desktop:gap-8"
        }
        aria-label="Điều hướng chính"
      >
        <Link
          className="mr-auto inline-flex min-h-11 items-center font-sans text-[28px] leading-none font-black tracking-[-0.065em] text-primary tablet:mr-0 tablet:text-[34px] desktop:mr-4"
          href="/"
        >
          YOLO
        </Link>
        <Link
          className="inline-flex min-h-11 items-center justify-center gap-[9px] hover:text-primary max-tablet:text-[13px]"
          href="/products"
        >
          Sản phẩm
        </Link>
        <Link
          className="inline-flex min-h-11 items-center justify-center gap-[9px] hover:text-primary max-tablet:text-[13px] max-laptop:hidden"
          href="/products?sort=newest"
        >
          Hàng mới
        </Link>
        <form
          className="ml-auto flex max-w-[330px] flex-1 items-center rounded-lg border border-border focus-within:outline-2 focus-within:outline-primary max-tablet:order-5 max-tablet:max-w-none max-tablet:shrink-0 max-tablet:basis-full"
          action="/products"
          role="search"
        >
          <Button
            variant="plain"
            size="icon-lg"
            type="submit"
            className="size-11 text-foreground"
            aria-label="Tìm kiếm"
          >
            <Search className="size-5" />
          </Button>
          <input
            className="min-h-11 w-full min-w-0 rounded-[7px] bg-background pr-3 font-normal leading-[1.4] outline-none! max-tablet:text-[16px]"
            type="search"
            name="q"
            placeholder="Tìm kiếm sản phẩm"
            maxLength={120}
            aria-label="Tìm kiếm sản phẩm"
          />
        </form>
        <Link
          className="inline-flex min-h-11 items-center justify-center gap-[9px] hover:text-primary"
          href="/account"
          aria-label="Tài khoản"
        >
          <UserRound />
          <span className="max-desktop:hidden">Tài khoản</span>
        </Link>
        {internal ? (
          <Link
            className="inline-flex min-h-11 items-center justify-center gap-[9px] hover:text-primary"
            href="/admin"
          >
            Quản trị <ArrowUpRight size={18} />
          </Link>
        ) : (
          <Link
            className="inline-flex min-h-11 items-center justify-center gap-[9px] hover:text-primary max-tablet:gap-1"
            href="/cart"
            aria-label={"Giỏ hàng, " + count + " sản phẩm"}
          >
            <ShoppingBag />
            <span className="max-desktop:hidden">Giỏ hàng</span>
            <b className="grid h-[21px] min-w-[21px] place-items-center rounded-full bg-primary px-1 text-[12px] text-primary-foreground">
              {count}
            </b>
          </Link>
        )}
      </nav>
    </header>
  );
}
