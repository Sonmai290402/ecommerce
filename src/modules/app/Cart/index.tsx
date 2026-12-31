"use client";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import { useEffect } from "react";
import {
  Trash2,
  ShoppingBag,
  ArrowLeft,
  Check,
  ArrowRight,
} from "lucide-react";
import { useBasket } from "@/components/providers/BasketProvider";
import { Photo } from "@/components/Photo";
import { Quantity } from "@/components/Quantity";
import { price } from "@/lib/format";
import {
  storefront,
  shopHeading,
  sectionTitle,
  warning,
  emptyState,
} from "../storefront";
import { Totals } from "../Orders/Shared";
import { useConfirmAction } from "@/components/notifications";
export default function Cart() {
  const { busy, error, refresh, cart, owner, change, internal } = useBasket();
  useEffect(() => {
    refresh();
  }, [refresh]);
  const { confirmAction, confirmDialog } = useConfirmAction();
  const rows = cart?.items ?? [];
  return (
    <div className={storefront}>
      {confirmDialog}
      <div
        className={
          sectionTitle + " border-b border-border pb-5 tablet:justify-start"
        }
      >
        <h1 className={shopHeading}>Giỏ hàng của bạn</h1>
        {rows.length > 0 && (
          <span className="text-sm text-muted-foreground">
            ({rows.reduce((sum, i) => sum + i.quantity, 0)} sản phẩm)
          </span>
        )}
      </div>
      {error && (
        <div className={warning} role="alert">
          {error}{" "}
          <Button
            variant="action"
            size="auto"
            type="button"
            disabled={busy}
            onClick={refresh}
          >
            Thử lại
          </Button>
        </div>
      )}
      {internal ? (
        <div className={emptyState}>
          Giỏ hàng dành cho khách mua.{" "}
          <Link className="hover:text-primary" href="/account">
            Xem tài khoản
          </Link>
        </div>
      ) : !cart || !rows.length ? (
        busy ? (
          <Skeleton className="h-40 w-full" />
        ) : (
          !error && (
            <div className={emptyState}>
              <ShoppingBag size={40} strokeWidth={1.3} />
              <h2 className={shopHeading}>Giỏ hàng đang trống</h2>
              <p>Chọn mẫu áo và kích cỡ bạn thích để bắt đầu.</p>
              <Button asChild size="shop">
                <Link href="/products">
                  Khám phá sản phẩm <ArrowRight size={18} />
                </Link>
              </Button>
            </div>
          )
        )
      ) : (
        <div className="grid grid-cols-1 items-start gap-5 laptop:grid-cols-[minmax(0,1.8fr)_minmax(320px,1fr)] laptop:gap-8">
          <section>
            {rows.map((row) => {
              const { variantId, quantity, seenPriceVnd } = row;
              const input = { variantId, quantity, seenPriceVnd };
              const name = row.name + " " + row.color + " " + row.size;
              return (
                <article
                  key={variantId}
                  className="grid grid-cols-[92px_minmax(0,1fr)] gap-3.5 border-b border-border py-4 tablet:grid-cols-[104px_1fr] tablet:gap-6 tablet:py-6"
                >
                  <div className="aspect-4/5 w-full overflow-hidden rounded-[10px] bg-muted">
                    <Photo url={row.url} alt={name} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-start justify-between gap-1 tablet:gap-3">
                      <h2 className="text-[15px] leading-tight font-semibold tracking-[-0.035em] tablet:text-[18px]">
                        {row.active ? (
                          <Link
                            className="inline-flex items-center hover:text-primary max-tablet:text-[15px]"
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
                      <Button
                        variant="plain"
                        size="auto"
                        type="button"
                        className="inline-flex min-h-7.5 min-w-7 items-center justify-center text-[14px] hover:text-primary tablet:min-w-9"
                        aria-label={"Xóa " + name}
                        disabled={busy}
                        onClick={async () => {
                          if (
                            await confirmAction(
                              "Xóa " + name + " khỏi giỏ hàng?",
                              "Xóa sản phẩm",
                            )
                          )
                            await change(input, true);
                        }}
                      >
                        <Trash2 size={18} />
                        <span className="max-tablet:hidden">Xóa</span>
                      </Button>
                    </div>
                    {row.color && (
                      <p className="mb-3 text-[14px] text-muted-foreground">
                        Màu: {row.color} | Kích cỡ: {row.size}
                      </p>
                    )}

                    {!row.active && (
                      <p className="my-3 text-[14px] text-destructive">
                        Đã ngừng bán. Hãy xóa khỏi giỏ.
                      </p>
                    )}
                    {row.overStock && (
                      <p className="my-3 text-[14px] text-destructive">
                        {row.availableQty
                          ? "Chỉ còn " +
                            row.availableQty +
                            " chiếc. Hãy giảm số lượng."
                          : "Đã hết hàng. Hãy xóa khỏi giỏ."}
                      </p>
                    )}
                    {row.priceChanged && (
                      <div className="my-3 text-[14px] text-destructive">
                        Giá sản phẩm đã thay đổi.{" "}
                        <Button
                          variant="action"
                          size="auto"
                          type="button"

                          disabled={busy || row.overStock}
                          onClick={() =>
                            change({ ...input, seenPriceVnd: row.priceVnd })
                          }
                        >
                          <Check size={15} />
                          Chấp nhận giá mới
                        </Button>
                      </div>
                    )}
                    <div className="mt-4.5 flex items-center flex-wrap gap-2.5 tablet:gap-3">
                      {row.active && (
                        <span
                          className={
                            "text-sm text-muted-foreground " +
                            (row.priceChanged ? "" : "max-tablet:hidden")
                          }
                        >
                          Đơn giá:{" "}
                          {row.priceChanged && (
                            <del>{price(row.seenPriceVnd)}</del>
                          )}{" "}
                          <b className="text-foreground">
                            {price(row.priceVnd)}
                          </b>
                        </span>
                      )}
                      <Quantity
                        compact
                        key={quantity}
                        value={quantity}
                        label={name}
                        max={row.availableQty}
                        update={(n) => change({ ...input, quantity: n })}
                        disabled={busy || !row.active || !row.availableQty}
                      />
                      {row.active && (
                        <b className="ml-auto text-sm tablet:text-lg">
                          {price(row.lineTotalVnd)}
                        </b>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
            <Button
              asChild
              variant="action"
              size="auto"
              className="mt-4 max-laptop:hidden"
            >
              <Link href="/products">
                <ArrowLeft /> Tiếp tục mua sắm
              </Link>
            </Button>
          </section>
          <aside className="rounded-lg border border-border bg-muted p-4 tablet:p-6">
            <h2 className="mb-5 text-lg font-semibold tracking-tight max-tablet:hidden">
              Tóm tắt đơn hàng
            </h2>
            <Totals
              subtotalVnd={cart.subtotalVnd}
              shippingFeeVnd={cart.shippingVnd}
              totalVnd={cart.totalVnd}
              estimate
              label="Tổng tạm tính"
            />
            {!cart.ready && (
              <div role="status" className={warning}>
                Vui lòng kiểm tra các sản phẩm được đánh dấu trước khi đặt hàng.
              </div>
            )}
            {!cart.ready || busy || error ? (
              <Button size="shop" className="mt-5 w-full" disabled>
                Tiến hành đặt hàng
              </Button>
            ) : (
              <Button asChild size="shop" className="mt-5 w-full">
                <Link href={owner ? "/checkout" : "/login?next=cart"}>
                  Tiến hành đặt hàng
                </Link>
              </Button>
            )}
            <p className="mt-3 text-center text-xs text-muted-foreground max-tablet:hidden">
              Chỉ hỗ trợ thanh toán khi nhận hàng (COD) trên toàn quốc.
            </p>
            <Button
              asChild
              size="auto"
              variant="action"
              className="mt-2 w-full laptop:hidden"
            >
              <Link href="/products">Tiếp tục mua sắm</Link>
            </Button>
          </aside>
        </div>
      )}
    </div>
  );
}
