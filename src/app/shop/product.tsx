"use client";
import Link from "next/link";
import { useState, useRef } from "react";
import {
  Check,
  ShoppingBag,
  Plus,
  X,
  Ruler,
  Truck,
  RotateCcw,
  ArrowRight,
} from "lucide-react";
import type { Product } from "@/server/catalog";
import { Photo, price, Quantity } from "./ui";
import { useBasket } from "./basket";

type Choice = Product["variants"][number];
function colors(p: Product) {
  return Array.from(
    new Map(p.variants.map((v) => [v.color.code, v.color])).values(),
  );
}
function images(p: Product, id: string) {
  const photos = p.images.filter((i) => i.colorId === id);
  const general = p.images.filter((i) => !i.colorId);
  return photos.length || general.length ? [...photos, ...general] : [];
}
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
    <details>
      <summary>
        <Ruler size={19} />
        Bảng số đo thành phẩm (cm)
      </summary>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {fields.map(([key, label]) => (
                <th key={key}>{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.size}>
                {fields.map(([key]) => (
                  <td key={key}>{row[key] ?? "—"}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  ) : null;
}
function Swatches({
  item,
  color,
  choose,
}: {
  item: Product;
  color: string;
  choose: (value: string) => void;
}) {
  return (
    <div className="swatches">
      {colors(item).map((c) => (
        <button
          key={c.id}
          type="button"
          title={c.name}
          aria-label={c.name}
          aria-pressed={color === c.code}
          onClick={() => choose(c.code)}
        >
          <span style={{ backgroundColor: c.hex ?? "#eee" }}>
            {!c.hex && c.name.slice(0, 1)}
          </span>
        </button>
      ))}
    </div>
  );
}
function initialColor(item: Product, requested?: string) {
  return (
    item.variants.find((v) => v.color.code === requested)?.color.code ??
    item.variants[0].color.code
  );
}
export function ProductView({
  item,
  requested,
  variantId,
  fee,
  quick = false,
}: {
  item: Product;
  requested?: string;
  variantId?: string;
  fee: string;
  quick?: boolean;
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
    <div className={"product-view" + (quick ? " compact" : "")}>
      <section className="gallery" aria-label="Ảnh sản phẩm">
        <div className="portrait">
          <Photo
            url={album[slide]?.url ?? null}
            alt={album[slide]?.altText ?? item.name}
          />
        </div>
        {album.length > 1 && (
          <div className="thumbs">
            {album.map((photo, i) => (
              <button
                key={photo.url}
                aria-label={"Xem ảnh " + (i + 1)}
                aria-pressed={i === slide}
                onClick={() => setSlide(i)}
              >
                <Photo url={photo.url} alt={photo.altText} />
              </button>
            ))}
          </div>
        )}
      </section>
      <div className="buy">
        <Link
          className="eyebrow"
          href={"/products?category=" + item.category.slug}
        >
          {item.category.name}
        </Link>
        {quick ? <h2>{item.name}</h2> : <h1>{item.name}</h1>}
        <p className="product-price">{price(item.priceVnd)}</p>
        {!quick && <p className="product-copy">{item.description}</p>}
        <fieldset>
          <legend>
            Màu sắc <span>· {current.name}</span>
          </legend>
          <Swatches item={item} color={color} choose={switchColor} />
        </fieldset>
        <fieldset>
          <legend>Kích cỡ</legend>
          <div className="size-options">
            {variants.map((v) => (
              <button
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
              </button>
            ))}
          </div>
        </fieldset>
        <p className="stock" aria-live="polite">
          {sold || (chosen && !max)
            ? "Hết hàng"
            : chosen
              ? "Còn " + max + " chiếc · " + chosen.sku
              : "Chọn kích cỡ để xem số lượng còn lại."}
        </p>
        {internal ? (
          <p>Đăng nhập bằng tài khoản khách hàng để mua sắm.</p>
        ) : (
          <div className="buy-buttons">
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
            <button
              className="primary"
              type="button"
              disabled={busy || sold || (!!chosen && !max) || !!error}
              onClick={add}
            >
              <ShoppingBag size={19} />
              {sold ? "Hết hàng" : "Thêm vào giỏ"}
            </button>
          </div>
        )}
        {error && (
          <div className="warning" role="alert">
            {error}{" "}
            <button className="text-btn" onClick={refresh}>
              Tải lại giỏ
            </button>
          </div>
        )}
        {note && (
          <p className="issue" role="alert">
            {note}
          </p>
        )}
        {added && (
          <p className="saved" role="status">
            <Check size={17} />
            Đã thêm vào giỏ <Link href="/cart">Xem giỏ hàng →</Link>
          </p>
        )}
        {quick ? (
          <Link
            className="back-link"
            href={"/products/" + item.slug + "?color=" + color}
          >
            Xem chi tiết <ArrowRight size={16} />
          </Link>
        ) : (
          <div className="policies">
            {item.material && (
              <p>
                <b>Chất liệu</b> · {item.material}
              </p>
            )}
            <Guide item={item} />
            <details>
              <summary>
                <Truck size={19} />
                Giao hàng và thanh toán
              </summary>
              <p>
                Phí giao hàng cố định {price(fee)} mỗi đơn. Thanh toán toàn bộ
                khi nhận hàng.
              </p>
            </details>
            <details>
              <summary>
                <RotateCcw size={19} />
                Đổi trả
              </summary>
              <p>
                Sau khi nhận hàng, vui lòng liên hệ trực tiếp cửa hàng và cung
                cấp mã đơn để được hỗ trợ đổi trả.
              </p>
            </details>
          </div>
        )}
      </div>
    </div>
  );
}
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
  const variants = item.variants.filter((v: Choice) => v.color.code === color);
  const active = variants[0].color;
  const image = images(item, active.id)[0];
  const sold = variants.every((v) => !v.availableQty);
  const href = "/products/" + item.slug + "?color=" + encodeURIComponent(color);
  return (
    <article className="product-card">
      <div className="card-media">
        <Link
          href={href}
          className="portrait"
          aria-label={"Xem " + item.name + " màu " + active.name}
        >
          <Photo url={image?.url ?? null} alt={image?.altText ?? item.name} />
        </Link>
        {sold && <span className="sold">Hết hàng</span>}
        <button
          type="button"
          className="quick"
          aria-label={"Thêm nhanh " + item.name}
          onClick={() => {
            setOpen(true);
            dialog.current?.showModal();
          }}
        >
          <Plus size={19} />
          <span>Thêm nhanh</span>
        </button>
      </div>
      <div className="card-text">
        <div>
          <h2>
            <Link href={href}>{item.name}</Link>
          </h2>
          <b>{price(item.priceVnd)}</b>
        </div>
        <Swatches item={item} color={color} choose={setColor} />
      </div>
      <dialog
        className="quick-dialog"
        aria-label={"Chọn biến thể " + item.name}
        ref={dialog}
        onClose={() => setOpen(false)}
      >
        <button
          className="icon close"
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
