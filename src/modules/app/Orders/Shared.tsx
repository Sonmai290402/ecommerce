import Link from "next/link";
import { Photo } from "@/components/Photo";
import { Skeleton } from "@/components/ui/skeleton";
import { price } from "@/lib/format";
import type { Quote } from "@/server/orders";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

export const panel = "min-w-0 rounded-lg border border-border p-4 tablet:p-6";
export const title =
  "mb-4 border-b border-border pb-2.5 text-base font-semibold tracking-tight tablet:text-lg";
export function OrderSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true">
      <Skeleton className="h-8 w-2/5" />
      <Skeleton className="h-44 w-full" />
      <Skeleton className="h-72 w-full" />
    </div>
  );
}
export function Trail({
  parent,
  href,
  current,
}: {
  parent: string;
  href: string;
  current: string;
}) {
  return (
    <Breadcrumb className="mb-5 max-tablet:hidden">
      <BreadcrumbList className="text-sm text-muted-foreground [&_a:hover]:text-primary">
        {href !== "/cart" && (
          <>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href="/">Trang chủ</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator>/</BreadcrumbSeparator>
          </>
        )}
        <BreadcrumbItem>
          <BreadcrumbLink asChild>
            <Link href={href}>{parent}</Link>
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator>/</BreadcrumbSeparator>
        <BreadcrumbItem>
          <BreadcrumbPage>{current}</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}
type Money = string | bigint;
export function Totals({
  subtotalVnd,
  shippingFeeVnd,
  totalVnd,
  label = "Tổng thanh toán (COD)",
  estimate = false,
}: {
  subtotalVnd: Money;
  shippingFeeVnd: Money;
  totalVnd: Money;
  label?: string;
  estimate?: boolean;
}) {
  return (
    <dl className="space-y-2 border-t border-border pt-4 text-sm tabular-nums tablet:text-[15px]">
      <div className="flex flex-wrap justify-between gap-x-3">
        <dt className="text-muted-foreground">Tạm tính</dt>
        <dd className="font-medium">{price(subtotalVnd)}</dd>
      </div>
      <div className="flex flex-wrap justify-between gap-x-3">
        <dt className="text-muted-foreground">
          Phí vận chuyển{estimate ? " dự kiến" : ""}
        </dt>
        <dd>{price(shippingFeeVnd)}</dd>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 border-t border-border pt-4">
        <dt className="text-base font-semibold">{label}</dt>
        <dd className="text-xl font-bold tracking-tight text-primary tablet:text-[27px]">
          {price(totalVnd)}
        </dd>
      </div>
    </dl>
  );
}
export function Products({
  order,
  detail = false,
}: {
  order: {
    quoteId?: string;
    items: Quote["items"];
    subtotalVnd: Money;
    shippingFeeVnd: Money;
    totalVnd: Money;
  };
  detail?: boolean;
}) {
  return (
    <>
      <ul className="divide-y divide-border pb-2">
        {order.items.map((row) => (
          <li
            key={row.variantId}
            className="flex items-center gap-3 py-4 first:pt-0 tablet:gap-4"
          >
            <div className="aspect-4/5 w-14 shrink-0 overflow-hidden rounded-md bg-muted tablet:w-16">
              <Photo url={row.url} alt={row.name} />
            </div>
            <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-2 gap-y-1">
              <div className="min-w-[6rem] flex-1 text-sm">
                <p className="font-medium">{row.name}</p>
                <p className="mt-1 text-xs text-muted-foreground tablet:text-sm">
                  {row.color} / Cỡ {row.size} · SL: {row.quantity}
                </p>
                {row.quantity > 1 && (
                  <p className="text-xs text-muted-foreground">
                    {price(row.unitPriceVnd)} / chiếc
                  </p>
                )}
              </div>
              <b className="text-sm tabular-nums tablet:text-base">
                {price(row.lineTotalVnd)}
              </b>
            </div>
          </li>
        ))}
      </ul>
      <div className={detail ? "ml-auto max-w-sm" : ""}>
        <Totals
          {...order}
          label={order.quoteId ? "Tổng thanh toán" : undefined}
        />
      </div>
    </>
  );
}
