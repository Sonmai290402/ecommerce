import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useState } from "react";
import {
  Check,
  ShoppingBag,
  Ruler,
  Truck,
  RotateCcw,
  ArrowRight,
} from "lucide-react";
import type { Product } from "@/server/catalog";
import { useBasket } from "@/components/providers/BasketProvider";
import { Photo } from "@/components/Photo";
import { Quantity } from "@/components/Quantity";
import { price } from "@/lib/format";
import { Swatches } from "@/components/product/Swatches";
import { initialColor, images } from "@/components/product/variants";
import { shopHeading, warning, saved } from "../storefront";

const summary =
  "flex min-h-7.5 cursor-pointer items-center gap-3 font-medium after:ml-auto after:text-[20px] after:content-['+'] group-open:mb-3.5 group-open:after:content-['−']";

function Guide({ item }: { item: Product }) {
  const rows = (
    item.sizeGuide as { rows?: Record<string, string | number>[] } | null
  )?.rows;
  const fields = [
    ["size", "Cỡ"],
    ["chest", "Vòng ngực"],
    ["waist", "Vòng eo"],
    ["hips", "Vòng mông"],
    ["length", "Dài"],
  ].filter(([key]) => rows?.some((row) => row[key]));
  return rows?.length ? (
    <details className="group border-t border-line py-4">
      <summary className={summary}>
        <Ruler size={19} />
        Bảng số đo thành phẩm (cm)
      </summary>
      <div className="min-w-0 overflow-x-auto">
        <table className="w-full text-left text-[14px]">
          <thead>
            <tr>
              {fields.map(([key, label]) => (
                <th
                  className="min-w-[54px] border-b border-[#eee] bg-[#f7f7f7] px-2.5 py-3 text-[13px]"
                  key={key}
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.size}>
                {fields.map(([key]) => (
                  <td
                    className="min-w-[54px] border-b border-[#eee] px-2.5 py-3"
                    key={key}
                  >
                    {row[key] ?? "—"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  ) : null;
}

export function ProductView({
  item,
  requested,
  variantId,
  fee,
  quick = false,
  preview = false,
}: {
  item: Product;
  requested?: string;
  variantId?: string;
  fee: string;
  quick?: boolean;
  preview?: boolean;
}) {
  const initial = item.variants.find((v) => v.id === variantId);
  const [color, setColor] = useState(
    initial?.color.code ?? initialColor(item, requested),
  );
  const [size, setSize] = useState(initial?.size.code ?? "");
  const [quantity, setQuantity] = useState(1);
  const [slide, setSlide] = useState(0);
  const [added, setAdded] = useState(false);
  const [note, setNote] = useState("");
  const { change, busy, cart, internal, error, refresh } = useBasket();
  const variants = item.variants.filter((v) => v.color.code === color);
  const chosen = variants.find((v) => v.size.code === size);
  const current = variants[0].color;
  const album = images(item, current.id);
  const max = chosen?.availableQty ?? 0;
  const inBag =
    cart?.items.find((v) => v.variantId === chosen?.id)?.quantity ?? 0;
  const sold = variants.every((v) => !v.availableQty);
  function reset() {
    setQuantity(1);
    setAdded(false);
    setNote("");
  }
  function switchColor(next: string) {
    if (next === color) return;
    reset();
    setColor(next);
    setSlide(0);
    if (
      !item.variants.some((v) => v.color.code === next && v.size.code === size)
    )
      setSize("");
  }
  async function add() {
    if (preview) return;
    if (!chosen) {
      setNote("Hãy chọn kích cỡ trước khi thêm vào giỏ.");
      return;
    }
    if (inBag + quantity > max) {
      setNote(
        "Trong giỏ đã có " + inBag + " chiếc. Kho hiện còn " + max + " chiếc.",
      );
      return;
    }
    const ok = await change({
      variantId: chosen.id,
      quantity: inBag + quantity,
      seenPriceVnd:
        cart?.items.find((i) => i.variantId === chosen.id)?.seenPriceVnd ??
        item.priceVnd,
    });
    if (ok) {
      setAdded(true);
      setNote("");
      setQuantity(1);
    }
  }
  return (
    <div
      className={`grid grid-cols-1 gap-5 ${quick ? "items-center laptop:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] laptop:gap-7.5" : "items-start laptop:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] laptop:gap-[clamp(28px,6vw,88px)]"}`}
    >
      <section
        className={
          quick
            ? "max-laptop:mx-auto max-laptop:w-[130px]"
            : "max-laptop:mx-auto max-laptop:w-full max-laptop:max-w-[540px]"
        }
        aria-label="Ảnh sản phẩm"
      >
        <div className="aspect-4/5 max-h-[760px] w-full overflow-hidden rounded-[10px] bg-surface">
          <Photo
            url={album[slide]?.url ?? null}
            alt={album[slide]?.altText ?? item.name}
          />
        </div>
        {album.length > 1 && (
          <div className="mt-3 flex items-center gap-3 overflow-x-auto">
            {album.map((photo, i) => (
              <Button
                variant="plain"
                size="auto"
                type="button"
                className="aspect-4/5 w-[70px] flex-none overflow-hidden rounded-[10px] border border-[#ccc] bg-white p-0.5 aria-pressed:border-primary"
                key={photo.url}
                aria-label={"Xem ảnh " + (i + 1)}
                aria-pressed={i === slide}
                onClick={() => setSlide(i)}
              >
                <Photo url={photo.url} alt={photo.altText} />
              </Button>
            ))}
          </div>
        )}
      </section>
      <div className={quick ? "min-w-0" : "min-w-0 laptop:py-4"}>
        {preview ? (
          <span className="text-xs font-bold tracking-wider text-primary uppercase">
            {item.category.name}
          </span>
        ) : (
          <Link
            className="text-[12px] font-bold tracking-[0.13em] text-primary uppercase"
            href={"/products?category=" + item.category.slug}
          >
            {item.category.name}
          </Link>
        )}
        {quick ? (
          <h2 className="mt-2.5 mb-3 text-[20px] font-bold tracking-[-0.035em] laptop:text-[24px]">
            {item.name}
          </h2>
        ) : (
          <h1 className={`${shopHeading} mt-2.5 mb-3`}>{item.name}</h1>
        )}
        <p
          className={`font-bold tracking-[-0.02em] ${quick ? "text-[18px]" : "text-[23px]"}`}
        >
          {price(item.priceVnd)}
        </p>
        {!quick && <p className="mt-3 text-[#616161]">{item.description}</p>}
        <fieldset className={quick ? "mt-3 laptop:mt-5" : "mt-5"}>
          <legend className="mb-2.5 font-semibold">
            Màu sắc <span className="font-normal">· {current.name}</span>
          </legend>
          <Swatches item={item} color={color} choose={switchColor} />
        </fieldset>
        <fieldset className={quick ? "mt-3 laptop:mt-5" : "mt-5"}>
          <legend className="mb-2.5 font-semibold">Kích cỡ</legend>
          <div className="flex flex-wrap items-center gap-3">
            {variants.map((v) => (
              <Button
                variant="outline"
                size="form"
                className="min-w-[54px] aria-pressed:border-primary aria-pressed:bg-[#fff5f6] aria-pressed:text-primary"
                key={v.id}
                type="button"
                disabled={!v.availableQty}
                aria-pressed={v.size.code === size}
                onClick={() => {
                  reset();
                  setSize(v.size.code);
                }}
              >
                {v.size.name}
                {!v.availableQty && " · Hết hàng"}
              </Button>
            ))}
          </div>
        </fieldset>
        {preview ? (
          <p className="mt-4 text-sm text-neutral-600">
            Sản phẩm mẫu để xem trước bố cục, chưa mở bán.
          </p>
        ) : (
          <>
            <p
              className="mt-3 min-h-6 text-[14px] text-[#616161]"
              aria-live="polite"
            >
              {sold || (chosen && !max)
                ? "Hết hàng"
                : chosen
                  ? "Còn " + max + " chiếc · " + chosen.sku
                  : "Chọn kích cỡ để xem số lượng còn lại."}
            </p>
            {internal ? (
              <p>Đăng nhập bằng tài khoản khách hàng để mua sắm.</p>
            ) : (
              <div className="mt-4 flex items-center gap-2 max-tablet:flex-wrap tablet:gap-3">
                <Quantity
                  key={quantity}
                  value={quantity}
                  max={max}
                  disabled={!max || busy}
                  update={(n) => {
                    setQuantity(n);
                    setNote("");
                    setAdded(false);
                  }}
                />
                <Button
                  size="shop"
                  className="flex-1 max-tablet:gap-2 max-tablet:px-2.5 max-tablet:whitespace-nowrap"
                  type="button"
                  disabled={busy || sold || (!!chosen && !max) || !!error}
                  onClick={add}
                >
                  <ShoppingBag size={19} />
                  {sold ? "Hết hàng" : "Thêm vào giỏ"}
                </Button>
              </div>
            )}
            {error && (
              <div className={warning} role="alert">
                {error}{" "}
                <Button
                  variant="action"
                  size="auto"
                  type="button"
                  onClick={refresh}
                >
                  Tải lại giỏ
                </Button>
              </div>
            )}
            {note && (
              <p className="my-3 text-[14px] text-[#9d172a]" role="alert">
                {note}
              </p>
            )}
            {added && (
              <p className={saved} role="status">
                <Check size={17} />
                Đã thêm vào giỏ{" "}
                <Link className="font-semibold text-primary" href="/cart">
                  Xem giỏ hàng →
                </Link>
              </p>
            )}
            {quick ? (
              <Button
                asChild
                variant="plain"
                size="auto"
                className="mt-3 inline-flex min-h-11 items-center justify-center gap-[9px] font-semibold text-primary"
              >
                <Link href={"/products/" + item.slug + "?color=" + color}>
                  Xem chi tiết <ArrowRight size={16} />
                </Link>
              </Button>
            ) : (
              <div className="mt-6">
                {item.material && (
                  <p className="pb-5">
                    <b>Chất liệu</b> · {item.material}
                  </p>
                )}
                <Guide item={item} />
                <details className="group border-t border-line py-4">
                  <summary className={summary}>
                    <Truck size={19} />
                    Giao hàng và thanh toán
                  </summary>
                  <p className="mt-3 text-[#616161]">
                    Phí giao hàng cố định {price(fee)} mỗi đơn. Thanh toán toàn
                    bộ khi nhận hàng.
                  </p>
                </details>
                <details className="group border-t border-line py-4">
                  <summary className={summary}>
                    <RotateCcw size={19} />
                    Đổi trả
                  </summary>
                  <p className="mt-3 text-[#616161]">
                    Sau khi nhận hàng, vui lòng liên hệ trực tiếp cửa hàng và
                    cung cấp mã đơn để được hỗ trợ đổi trả.
                  </p>
                </details>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
