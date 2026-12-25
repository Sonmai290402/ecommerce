"use client";
import Link from "next/link";
import { useEffect } from "react";
import {
  Trash2,
  ShoppingBag,
  RefreshCw,
  Check,
  ArrowRight,
} from "lucide-react";
import { useBasket } from "../shop/basket";
import { price, Photo, Quantity } from "../shop/ui";
export default function Cart() {
  const { busy, error, refresh, cart, owner, change, internal } = useBasket();
  useEffect(() => {
    refresh();
  }, [refresh]);
  const rows = cart?.items ?? [];
  return (
    <div className="shop cart-view">
      <div className="section-title">
        <h1>Giỏ hàng</h1>
        <button className="text-btn" onClick={refresh} disabled={busy}>
          <RefreshCw size={16} /> Cập nhật
        </button>
      </div>
      {error && (
        <div className="warning" role="alert">
          {error}{" "}
          <button className="text-btn" disabled={busy} onClick={refresh}>
            Thử lại
          </button>
        </div>
      )}
      {internal ? (
        <div className="empty">
          Giỏ hàng dành cho khách mua.{" "}
          <Link href="/account">Xem tài khoản</Link>
        </div>
      ) : !cart || !rows.length ? (
        busy ? (
          <p role="status">Đang tải giỏ hàng…</p>
        ) : (
          !error && (
            <div className="empty">
              <ShoppingBag size={40} strokeWidth={1.3} />
              <h2>Giỏ hàng đang trống</h2>
              <p>Chọn mẫu áo và kích cỡ bạn thích để bắt đầu.</p>
              <Link className="primary" href="/products">
                Khám phá sản phẩm <ArrowRight size={18} />
              </Link>
            </div>
          )
        )
      ) : (
        <div className="cart-split">
          <section>
            {rows.map((row) => {
              const { variantId, quantity, seenPriceVnd } = row;
              const input = { variantId, quantity, seenPriceVnd };
              const name = row.name + " " + row.color + " " + row.size;
              return (
                <article key={variantId} className="cart-row">
                  <div className="cart-photo">
                    <Photo url={row.url} alt={name} />
                  </div>
                  <div className="cart-info">
                    <div className="section-title">
                      <h2>
                        {row.active ? (
                          <Link
                            href={
                              "/products/" + row.slug + "?variant=" + variantId
                            }
                          >
                            {row.name}
                          </Link>
                        ) : (
                          row.name
                        )}
                      </h2>
                      <button
                        className="icon"
                        aria-label={"Xóa " + name}
                        disabled={busy}
                        onClick={() => change(input, true)}
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                    {row.color && (
                      <p>
                        {row.color} · Cỡ {row.size}
                      </p>
                    )}
                    {row.active && (
                      <div>
                        {row.priceChanged && (
                          <del>{price(row.seenPriceVnd)}</del>
                        )}{" "}
                        {price(row.priceVnd)}
                      </div>
                    )}
                    {!row.active && (
                      <p className="issue">Đã ngừng bán. Hãy xóa khỏi giỏ.</p>
                    )}
                    {row.overStock && (
                      <p className="issue">
                        {row.availableQty
                          ? "Chỉ còn " +
                            row.availableQty +
                            " chiếc. Hãy giảm số lượng."
                          : "Đã hết hàng. Hãy xóa khỏi giỏ."}
                      </p>
                    )}
                    {row.priceChanged && (
                      <div className="issue">
                        Giá sản phẩm đã thay đổi.{" "}
                        <button
                          className="text-btn"
                          disabled={busy || row.overStock}
                          onClick={() =>
                            change({ ...input, seenPriceVnd: row.priceVnd })
                          }
                        >
                          <Check size={15} />
                          Chấp nhận giá mới
                        </button>
                      </div>
                    )}
                    <div className="row-end">
                      <Quantity
                        key={quantity}
                        value={quantity}
                        label={name}
                        max={row.availableQty}
                        update={(n) => change({ ...input, quantity: n })}
                        disabled={busy || !row.active || !row.availableQty}
                      />
                      {row.active && <b>{price(row.lineTotalVnd)}</b>}
                    </div>
                  </div>
                </article>
              );
            })}
            <Link className="back-link" href="/products">
              ← Tiếp tục mua sắm
            </Link>
          </section>
          <aside className="summary">
            <h2>Tóm tắt giỏ hàng</h2>
            <p>
              <span>Tiền hàng</span>
              {price(cart.subtotalVnd)}
            </p>
            <p>
              <span>Phí giao dự kiến</span>
              {price(cart.shippingVnd)}
            </p>
            <p className="sum">
              <b>Tổng dự kiến</b>
              <b>{price(cart.totalVnd)}</b>
            </p>
            <small>
              Thanh toán khi nhận hàng. Giỏ hàng chưa giữ chỗ trong kho.
            </small>
            {!cart.ready && (
              <div role="status" className="warning">
                Vui lòng xử lý các mặt hàng được đánh dấu trước khi đặt hàng.
              </div>
            )}
            {!owner ? (
              <>
                <Link href="/login?next=cart" className="primary">
                  Đăng nhập để lưu giỏ <ArrowRight size={18} />
                </Link>
                <small>Giỏ hiện chỉ được lưu trên thiết bị này.</small>
              </>
            ) : (
              <div className="saved">
                <Check size={17} /> Đã lưu vào tài khoản
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
