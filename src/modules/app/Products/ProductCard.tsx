import Link from "next/link";
import { useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import type { Product } from "@/server/catalog";
import { Photo } from "@/components/Photo";
import { price } from "@/lib/format";
import { Swatches } from "./Swatches";
import { initialColor, images } from "./variants";
import { ProductView } from "./ProductView";

export function ProductCard({
  item,
  requested,
  fee,
}: {
  item: Product;
  requested?: string;
  fee: string;
}) {
  const [color, setColor] = useState(initialColor(item, requested));
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const variants = item.variants.filter((v) => v.color.code === color);
  const active = variants[0].color;
  const image = images(item, active.id)[0];
  const sold = variants.every((v) => !v.availableQty);
  const href = "/products/" + item.slug + "?color=" + encodeURIComponent(color);
  return (
    <article className="min-w-0">
      <div className="group relative">
        <Link
          href={href}
          className="block aspect-4/5 overflow-hidden rounded-[10px] bg-surface motion-safe:[&_img]:transition-transform motion-safe:[&_img]:duration-250 motion-safe:[&_img]:ease-out group-hover:[&_img]:scale-[1.03]"
          aria-label={"Xem " + item.name + " màu " + active.name}
        >
          <Photo url={image?.url ?? null} alt={image?.altText ?? item.name} />
        </Link>
        {sold && (
          <span className="pointer-events-none absolute top-2 left-2 rounded-[5px] bg-white px-2 py-1 text-[12px] font-semibold text-[#333] tablet:top-3 tablet:left-3 tablet:px-2.5 tablet:py-1.5">
            Hết hàng
          </span>
        )}
        <button
          type="button"
          className="absolute right-2 bottom-2 flex size-10 items-center justify-center gap-1.5 rounded-lg bg-white text-[13px] font-semibold hover:bg-primary hover:text-white tablet:right-3 tablet:bottom-3 tablet:h-11 tablet:w-auto tablet:px-[13px]"
          aria-label={"Thêm nhanh " + item.name}
          onClick={() => {
            setOpen(true);
            dialog.current?.showModal();
          }}
        >
          <Plus size={19} />
          <span className="max-tablet:hidden">Thêm nhanh</span>
        </button>
      </div>
      <div className="mt-2.5 grid items-start justify-between gap-1.5 tablet:mt-3.5 tablet:flex tablet:flex-wrap">
        <div>
          <h2 className="mb-1 text-[14px] font-medium tablet:text-[16px]">
            <Link className="hover:text-primary" href={href}>
              {item.name}
            </Link>
          </h2>
          <b className="text-[14px] tablet:text-[16px]">
            {price(item.priceVnd)}
          </b>
        </div>
        <Swatches compact item={item} color={color} choose={setColor} />
      </div>
      <dialog
        className="fixed m-auto max-h-[90dvh] w-[min(520px,100%_-_24px)] overflow-auto overscroll-contain rounded-[14px] bg-white p-6 text-neutral-900 backdrop:bg-[#14141480] laptop:w-[min(820px,100%_-_32px)] laptop:p-9"
        aria-label={"Chọn biến thể " + item.name}
        ref={dialog}
        onClose={() => setOpen(false)}
      >
        <button
          className="absolute top-1.5 right-2.5 inline-flex min-h-11 min-w-9 items-center justify-center bg-white text-[14px] hover:text-primary"
          aria-label="Đóng"
          onClick={() => dialog.current?.close()}
        >
          <X />
        </button>
        {open && <ProductView quick item={item} requested={color} fee={fee} />}
      </dialog>
    </article>
  );
}
