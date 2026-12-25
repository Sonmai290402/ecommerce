"use client";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Search,
  UserRound,
  ShoppingBag,
  Minus,
  Plus,
  ImageOff,
  ArrowUpRight,
} from "lucide-react";
import { useBasket } from "./basket";

export const price = (raw: string) =>
  BigInt(raw).toLocaleString("vi-VN") + " đ";
export function Photo({ url, alt }: { url: string | null; alt: string }) {
  const [broken, setBroken] = useState("");
  if (!url || broken === url)
    return (
      <div className="no-photo">
        <ImageOff size={22} />
        Ảnh chưa có
      </div>
    );
  return (
    <Image
      src={url}
      alt={alt}
      width={640}
      height={800}
      unoptimized
      onError={() => setBroken(url)}
    />
  );
}
export function Quantity({
  value,
  max,
  update,
  disabled = false,
  label = "",
}: {
  value: number;
  max: number;
  update: (n: number) => void;
  disabled?: boolean;
  label?: string;
}) {
  const [text, setText] = useState(String(value));
  function commit() {
    const n = Number(text);
    setText(String(value));
    if (Number.isInteger(n) && n > 0 && n !== value && (n <= max || n < value))
      update(n);
  }
  return (
    <div className="stepper">
      <button
        type="button"
        disabled={disabled || value <= 1}
        onClick={() => update(value - 1)}
        aria-label={"Giảm số lượng " + label}
      >
        <Minus size={16} />
      </button>
      <input
        aria-label={"Số lượng " + label}
        inputMode="numeric"
        disabled={disabled}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            e.currentTarget.blur();
          }
        }}
      />
      <button
        type="button"
        disabled={disabled || value >= max}
        onClick={() => update(value + 1)}
        aria-label={"Tăng số lượng " + label}
      >
        <Plus size={16} />
      </button>
    </div>
  );
}
export function Header() {
  const { cart, internal } = useBasket();
  const count = cart?.items.reduce((n, i) => n + i.quantity, 0) ?? 0;
  return (
    <header className="shop-head">
      <nav aria-label="Điều hướng chính">
        <Link className="brand" href="/">
          FORM
        </Link>
        <Link className="shop-link" href="/products">
          Sản phẩm
        </Link>
        <Link className="shop-link" href="/products?sort=newest">
          Hàng mới
        </Link>
        <form action="/products" role="search">
          <button aria-label="Tìm kiếm">
            <Search size={20} />
          </button>
          <input
            type="search"
            name="q"
            placeholder="Tìm kiếm sản phẩm"
            maxLength={120}
            aria-label="Tìm kiếm sản phẩm"
          />
        </form>
        <Link href="/account" aria-label="Tài khoản">
          <UserRound />
          <span>Tài khoản</span>
        </Link>
        {internal ? (
          <Link href="/admin">
            Quản trị <ArrowUpRight size={18} />
          </Link>
        ) : (
          <Link
            className="bag"
            href="/cart"
            aria-label={"Giỏ hàng, " + count + " sản phẩm"}
          >
            <ShoppingBag />
            <span>Giỏ hàng</span>
            <b>{count}</b>
          </Link>
        )}
      </nav>
    </header>
  );
}
export function Footer() {
  return (
    <footer>
      <div>
        <Link className="brand" href="/">
          FORM
        </Link>
        <span>Trang phục hằng ngày</span>
        <Link href="/products">Sản phẩm</Link>
        <Link href="/account">Tài khoản</Link>
        <Link href="/cart">Giỏ hàng</Link>
      </div>
    </footer>
  );
}
