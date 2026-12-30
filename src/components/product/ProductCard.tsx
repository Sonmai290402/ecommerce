import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useState } from "react";
import { Plus } from "lucide-react";
import type { Product } from "@/server/catalog";
import { Photo } from "@/components/Photo";
import { price } from "@/lib/format";
import { Swatches } from "./Swatches";
import { initialColor, images } from "./variants";

type Props = {
  item: Product;
  requested?: string;
  isNew?: boolean;
  preview?: boolean;
  onQuickView: (color: string) => void;
};

export function ProductCard({
  item,
  requested,
  isNew,
  preview,
  onQuickView,
}: Props) {
  const [color, setColor] = useState(initialColor(item, requested));
  const variants = item.variants.filter((v) => v.color.code === color);
  const active = variants[0].color;
  const image = images(item, active.id)[0];
  const sold = variants.every((v) => !v.availableQty);
  const href = "/products/" + item.slug + "?color=" + encodeURIComponent(color);
  const open = () => onQuickView(color);
  const label = "Xem " + item.name + " màu " + active.name;
  const photo = (
    <Photo url={image?.url ?? null} alt={image?.altText ?? item.name} />
  );

  return (
    <article className="flex min-w-0 flex-col">
      <div className="group relative aspect-4/5 overflow-hidden rounded-lg bg-muted motion-safe:[&_img]:transition-transform motion-safe:[&_img]:duration-300 motion-safe:group-hover:[&_img]:scale-[1.03]">
        {preview ? (
          <Button
            variant="plain"
            size="auto"
            type="button"
            className="block size-full focus-visible:-outline-offset-3!"
            aria-label={label}
            onClick={open}
          >
            {photo}
          </Button>
        ) : (
          <Link
            href={href}
            className="block size-full focus-visible:-outline-offset-3!"
            aria-label={label}
          >
            {photo}
          </Link>
        )}
        {(sold || isNew) && (
          <span
            className={`pointer-events-none absolute top-2 left-2 rounded px-2 py-1 text-xs font-semibold tablet:top-3 tablet:left-3 ${sold ? "bg-background text-foreground/80" : "bg-primary-soft text-primary"}`}
          >
            {sold ? "Hết hàng" : "Mới"}
          </span>
        )}
        <Button
          variant="plain"
          size="auto"
          type="button"
          className={`absolute inset-x-3 bottom-3 flex min-h-11 items-center justify-center gap-2 rounded-lg bg-background text-sm font-semibold hover:bg-primary hover:text-primary-foreground motion-safe:transition-opacity [@media(hover:hover)]:opacity-0 group-focus-within:opacity-100! group-hover:opacity-100! ${preview ? "[@media(hover:none)]:hidden" : "max-tablet:left-auto max-tablet:w-11"}`}
          aria-label={(preview ? "Xem nhanh " : "Thêm nhanh ") + item.name}
          onClick={open}
        >
          {!preview && <Plus size={18} />}
          <span className={preview ? "" : "max-tablet:hidden"}>
            {preview ? "Xem nhanh" : "Thêm nhanh vào giỏ"}
          </span>
        </Button>
      </div>
      <div className="mt-1.5 tablet:mt-2.5">
        <Swatches compact item={item} color={color} choose={setColor} />
      </div>
      <h3 className="mt-1.5 mb-1 text-sm leading-5 tablet:mt-2.5 tablet:text-[15px] tablet:leading-6">
        {preview ? (
          <Button
            variant="plain"
            size="auto"
            type="button"
            onClick={open}
            className="block text-left font-normal whitespace-normal hover:text-primary tablet:text-[15px]"
          >
            {item.name}
          </Button>
        ) : (
          <Link href={href} className="hover:text-primary">
            {item.name}
          </Link>
        )}
      </h3>
      <p className="mt-auto text-[15px] leading-6 font-semibold tablet:text-[17px]">
        {price(item.priceVnd)}
      </p>
    </article>
  );
}
