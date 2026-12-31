import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, Check, CircleCheck, Clock3, Truck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { requireCustomer } from "@/server/session";
import { getServices } from "@/server/app.module";
import { ApiError } from "@/server/errors";
import type { OrderDetail } from "@/server/orders";
import { AccountShell } from "../Account/AccountShell";
import { storefront, shopHeading, emptyState } from "../storefront";
import { Products, OrderSkeleton, panel, title } from "./Shared";
import { Badge, labels, date, time } from "./status";
import { Cancel } from "./Cancel";

const payment = "Thanh toán khi nhận hàng (COD)";
function Recipient({
  order,
  success = false,
}: {
  order: OrderDetail;
  success?: boolean;
}) {
  return (
    <section
      className={
        panel +
        " space-y-2 text-sm " +
        (success ? "bg-muted" : "max-tablet:bg-muted")
      }
    >
      <h2 className={title}>
        Thông tin người nhận
        {!success && (
          <span className="max-tablet:hidden"> và địa chỉ giao hàng</span>
        )}
      </h2>
      <p>
        <b>{order.recipientName}</b> · {order.phone}
      </p>
      <p>{order.shippingAddress}</p>
      {order.note && (
        <p className="text-muted-foreground">Ghi chú: {order.note}</p>
      )}
      {success && <p className="font-medium text-primary">{payment}</p>}
    </section>
  );
}
function Success({ order }: { order: OrderDetail }) {
  return (
    <div className={storefront + " mx-auto max-w-[800px] tablet:pt-5"}>
      <div className="mb-7 flex flex-col items-center gap-4 border-b border-border pb-6 text-center">
        <span className="grid size-16 place-items-center rounded-full bg-primary-soft">
          <CircleCheck className="size-9 fill-primary text-primary-foreground" />
        </span>
        <h1 className={shopHeading}>Đặt hàng thành công</h1>
        <p className="max-w-md text-muted-foreground">
          Cảm ơn bạn đã tin tưởng lựa chọn YOLO. Đơn hàng của bạn đã được ghi
          nhận và đang chờ xác nhận.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Link
            href={"/account/orders/" + order.code}
            className="rounded-md bg-muted px-3 py-1 text-sm hover:text-primary"
          >
            Mã đơn hàng: <b>{order.code}</b>
          </Link>
          <Badge status={order.status} />
        </div>
      </div>
      <div className="grid gap-5 tablet:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
        <Recipient order={order} success />
        <section className={panel}>
          <h2 className={title}>Chi tiết sản phẩm</h2>
          <Products order={order} />
        </section>
      </div>
      <div className="mt-7 flex flex-col justify-center gap-3 tablet:flex-row">
        <Button asChild size="shop">
          <Link href="/products">Tiếp tục mua sắm</Link>
        </Button>
        <Button asChild variant="outline" size="shop">
          <Link href="/account/orders">Xem đơn hàng của tôi</Link>
        </Button>
      </div>
    </div>
  );
}
const descriptions = {
  PENDING: "YOLO đang tiếp nhận và kiểm tra đơn hàng.",
  CONFIRMED: "YOLO đã xác nhận đơn và đang chuẩn bị hàng.",
  SHIPPING: "Đơn hàng đã được bàn giao cho đơn vị vận chuyển.",
  DELIVERED: "Đơn đã giao thành công và thu đủ tiền.",
  CANCELLED: "Đơn hàng đã được hủy.",
  RETURNING: "Giao hàng không thành công. Hàng đang được chuyển về kho.",
  RETURNED: "Cửa hàng đã nhận lại hàng.",
};
function Timeline({ order }: { order: OrderDetail }) {
  return (
    <section className={panel}>
      <h2 className={title}>Tiến trình đơn hàng</h2>
      <ol className="space-y-4">
        {order.history.map(({ stepNo, toStatus, createdAt }, index) => {
          const Icon =
            toStatus === "CANCELLED"
              ? X
              : toStatus === "PENDING"
                ? Clock3
                : toStatus === "SHIPPING"
                  ? Truck
                  : Check;
          return (
            <li key={stepNo} className="flex items-start gap-3">
              <span
                className={
                  "grid size-7 shrink-0 place-items-center rounded-full " +
                  (index
                    ? "bg-primary-soft text-primary"
                    : "bg-primary text-primary-foreground")
                }
              >
                <Icon className="size-4" />
              </span>
              <div>
                <p className="font-medium">{labels[toStatus]}</p>
                <p className="text-sm text-muted-foreground">
                  {date(createdAt)} {time(createdAt)} · {descriptions[toStatus]}
                </p>
              </div>
            </li>
          );
        })}
        <li className="flex items-start gap-3">
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
            <Check className="size-4" />
          </span>
          <div>
            <p className="font-medium">Đặt hàng thành công</p>
            <p className="text-sm text-muted-foreground">
              {date(order.createdAt)} {time(order.createdAt)} · Hệ thống đã ghi
              nhận đơn hàng thanh toán COD.
            </p>
          </div>
        </li>
      </ol>
    </section>
  );
}
async function Details({
  params,
  searchParams,
}: PageProps<"/account/orders/[code]">) {
  const user = await requireCustomer("orders");
  const { code } = await params;
  const { success } = await searchParams;
  const { orders } = await getServices();
  const order = await orders.detail(user, code).catch((error) => {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  });
  if (!order)
    return (
      <div className={emptyState}>
        <h1 className={shopHeading}>Không tìm thấy đơn hàng</h1>
        <Button asChild size="shop">
          <Link href="/account/orders">Xem đơn hàng của tôi</Link>
        </Button>
      </div>
    );
  if (success === "1" && order.status === "PENDING")
    return <Success order={order} />;
  const cancel = order.status === "PENDING" && <Cancel code={code} />;
  return (
    <AccountShell user={user} code={code}>
      <div className="space-y-5 tablet:space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 tablet:rounded-lg tablet:border tablet:border-border tablet:p-6">
          <div className="flex items-start gap-3">
            <Button
              asChild
              size="icon"
              variant="secondary"
              className="max-tablet:hidden"
            >
              <Link
                href="/account/orders"
                aria-label="Quay lại danh sách đơn hàng"
              >
                <ArrowLeft />
              </Link>
            </Button>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight tablet:text-2xl">
                  <span className="max-tablet:hidden">Đơn hàng </span>#{code}
                </h1>
                <Badge status={order.status} />
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                Đặt lúc {time(order.createdAt)} ngày {date(order.createdAt)}
              </p>
            </div>
          </div>
          <div className="max-tablet:hidden">{cancel}</div>
        </div>
        <Timeline order={order} />
        <div className="grid gap-5 tablet:grid-cols-2">
          <Recipient order={order} />
          <section className={panel}>
            <h2 className={title}>Thanh toán và vận chuyển</h2>
            <dl className="space-y-2 text-sm [&_div]:flex [&_div]:flex-wrap [&_div]:justify-between [&_div]:gap-x-2 [&_dt]:text-muted-foreground">
              <div>
                <dt>Phương thức</dt>
                <dd>{payment}</dd>
              </div>
              <div>
                <dt>Vận chuyển</dt>
                <dd>Giao hàng tiêu chuẩn YOLO</dd>
              </div>
              <div>
                <dt>Trạng thái thanh toán</dt>
                <dd>
                  {order.paymentStatus === "PAID"
                    ? "Đã thanh toán"
                    : ["CANCELLED", "RETURNING", "RETURNED"].includes(
                          order.status,
                        )
                      ? "Không thu tiền"
                      : "Chưa thanh toán"}
                </dd>
              </div>
            </dl>
          </section>
        </div>
        <section className={panel}>
          <h2 className={title}>Danh sách sản phẩm</h2>
          <Products order={order} detail />
        </section>
        {cancel && <div className="tablet:hidden">{cancel}</div>}
      </div>
    </AccountShell>
  );
}
export default function Detail(props: PageProps<"/account/orders/[code]">) {
  return (
    <Suspense fallback={<OrderSkeleton />}>
      <Details {...props} />
    </Suspense>
  );
}
