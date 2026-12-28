import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-line bg-surface font-store">
      <div className="mx-auto w-[calc(100%-2rem)] max-w-7xl flex flex-wrap items-center gap-x-5 gap-y-3 py-6 text-[13px] tablet:gap-8 tablet:py-9 tablet:text-[14px]">
        <Link
          className="font-sans text-[26px] leading-none font-black tracking-[-0.065em] text-primary"
          href="/"
        >
          YOLO
        </Link>
        <span className="mr-auto text-[#606060] max-tablet:basis-3/5">
          Trang phục hằng ngày
        </span>
        <Link className="hover:text-primary" href="/products">
          Sản phẩm
        </Link>
        <Link className="hover:text-primary" href="/account">
          Tài khoản
        </Link>
        <Link className="hover:text-primary" href="/cart">
          Giỏ hàng
        </Link>
      </div>
    </footer>
  );
}
