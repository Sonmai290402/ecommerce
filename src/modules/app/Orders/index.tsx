import { Suspense } from "react";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { requireCustomer } from "@/server/session";
import { getServices } from "@/server/app.module";
import type { OrderList } from "@/server/orders";
import type { OrderStatus } from "@/generated/prisma/client";
import { price } from "@/lib/format";
import { Photo } from "@/components/Photo";
import { Button } from "@/components/ui/button";
import { AccountShell } from "../Account/AccountShell";
import { emptyState, shopHeading } from "../storefront";
import { OrderSkeleton, panel } from "./Shared";
import { Badge, labels, date } from "./status";

function OrderCard({ order }: { order: OrderList["items"][number] }) {
  const { items, code, status, createdAt, totalVnd } = order;
  const first = items[0];
  return (
    <article className={panel}>
      <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
        <div>
          <h2 className="text-sm font-semibold tabular-nums tablet:text-base">
            {code}
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground tablet:text-sm">
            <span className="max-tablet:hidden">Ngày đặt: </span>
            {date(createdAt)}
          </p>
        </div>
        <Badge status={status} />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3 tablet:gap-5">
        <div className="flex gap-2">
          {items.slice(0, 2).map((row, i) => (
            <div
              key={row.variantId}
              className={
                "aspect-4/5 w-14 overflow-hidden rounded-md bg-muted tablet:w-16 " +
                (i ? "max-desktop:hidden" : "")
              }
            >
              <Photo url={row.url} alt={row.name} />
            </div>
          ))}
        </div>
        <div className="min-w-32 flex-1">
          <p className="text-sm font-medium tablet:text-base">
            {first?.name}
            {items.length > 1 && (
              <>
                <span className="tablet:hidden"> (+{items.length - 1})</span>
                <span className="max-tablet:hidden">
                  {" "}
                  và {items.length - 1} sản phẩm khác
                </span>
              </>
            )}
          </p>
          <p className="mt-1 text-xs text-muted-foreground tablet:text-sm">
            {items.length === 1
              ? first.color + " / Cỡ " + first.size + " · SL: " + first.quantity
              : items.reduce((n, i) => n + i.quantity, 0) + " sản phẩm"}{" "}
            · COD
          </p>
          <b className="tablet:hidden">{price(totalVnd)}</b>
        </div>
        <div className="text-right max-tablet:hidden">
          <p className="text-sm text-muted-foreground">Tổng tiền</p>
          <b className="text-lg">{price(totalVnd)}</b>
        </div>
        <Button
          asChild
          size="form"
          variant="outline"
          className={
            "max-tablet:w-full " +
            (status === "PENDING" ? "border-primary text-primary" : "")
          }
        >
          <Link href={"/account/orders/" + code}>Xem chi tiết</Link>
        </Button>
      </div>
    </article>
  );
}
function url(status: string, page = 1) {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (page > 1) params.set("page", String(page));
  return "/account/orders" + (params.size ? "?" + params : "");
}
async function List({ searchParams }: PageProps<"/account/orders">) {
  const user = await requireCustomer("orders");
  const query = await searchParams;
  const status =
    typeof query.status === "string" && Object.hasOwn(labels, query.status)
      ? (query.status as OrderStatus)
      : "";
  const page =
    typeof query.page === "string" && /^[1-9]\d{0,5}$/.test(query.page)
      ? Number(query.page)
      : 1;
  const { orders } = await getServices();
  const { counts, items, total, pageSize } = await orders.list(
    user,
    { page, pageSize: 10 },
    status,
  );
  const pages = Math.ceil((status ? (counts[status] ?? 0) : total) / pageSize);
  const tabs = (Object.keys(labels) as OrderStatus[]).filter(
    (s) =>
      counts[s] ||
      s === status ||
      ["PENDING", "SHIPPING", "DELIVERED", "CANCELLED"].includes(s),
  );
  return (
    <AccountShell user={user}>
      <h1 className={shopHeading}>Đơn hàng của tôi</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Theo dõi trạng thái xử lý và lịch sử mua sắm của bạn tại YOLO.
      </p>
      <nav
        aria-label="Lọc theo trạng thái đơn hàng"
        className="my-5 flex gap-2 overflow-x-auto [scrollbar-width:none] border-b border-border pb-4"
      >
        {["" as const, ...tabs].map((s) => (
          <Button
            key={s}
            variant={s === status ? "default" : "secondary"}
            size="form"
            asChild
            className="px-3 border-transparent text-sm font-medium whitespace-nowrap"
          >
            <Link
              aria-current={s === status ? "page" : undefined}
              href={url(s)}
            >
              {s ? labels[s] : "Tất cả"} ({s ? (counts[s] ?? 0) : total})
            </Link>
          </Button>
        ))}
      </nav>
      <div className="space-y-4">
        {items.map((order) => (
          <OrderCard key={order.code} order={order} />
        ))}
      </div>
      {!items.length && (
        <div className={emptyState}>
          <ShoppingBag size={40} />
          <p>
            {total ? "Không có đơn hàng phù hợp." : "Bạn chưa có đơn hàng nào."}
          </p>
          <Button asChild size="shop">
            <Link href={total ? "/account/orders" : "/products"}>
              {total ? "Xem tất cả đơn hàng" : "Khám phá sản phẩm"}
            </Link>
          </Button>
        </div>
      )}
      {pages > 1 && items.length > 0 && (
        <nav className="mt-6 flex items-center justify-center gap-4">
          {page > 1 && (
            <Button asChild variant="outline">
              <Link href={url(status, page - 1)}>Trang trước</Link>
            </Button>
          )}
          Trang {page}/{pages}
          {page < pages && (
            <Button asChild variant="outline">
              <Link href={url(status, page + 1)}>Trang sau</Link>
            </Button>
          )}
        </nav>
      )}
    </AccountShell>
  );
}
export default function Orders(props: PageProps<"/account/orders">) {
  return (
    <Suspense fallback={<OrderSkeleton />}>
      <List {...props} />
    </Suspense>
  );
}
