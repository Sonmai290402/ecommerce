import { Suspense } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { requireCustomer } from "@/server/session";
import { getServices } from "@/server/app.module";
import { ApiError } from "@/server/errors";
import { OrderSkeleton, Trail } from "../Orders/Shared";
import { storefront, shopHeading, emptyState } from "../storefront";
import { CheckoutForm } from "./CheckoutForm";

async function Payment() {
  const user = await requireCustomer("cart");
  const { orders } = await getServices();
  const quote = await orders.quote(user).catch((error) => {
    if (error instanceof ApiError) return error.message;
    throw error;
  });
  if (typeof quote === "string")
    return (
      <div className={emptyState}>
        <h2 className="text-xl font-semibold">{quote}</h2>
        <Button asChild size="shop">
          <Link href="/cart">Quay lại giỏ hàng</Link>
        </Button>
      </div>
    );
  return (
    <CheckoutForm
      key={quote.quoteId}
      quote={quote}
      fullName={user.fullName}
      phone={user.phone ?? ""}
    />
  );
}
export default function Checkout() {
  return (
    <div className={storefront}>
      <Trail parent="Giỏ hàng" href="/cart" current="Thanh toán" />
      <h1
        className={
          shopHeading +
          " mb-6 tablet:mb-8 tablet:border-b tablet:border-border tablet:pb-6"
        }
      >
        Thanh toán đơn hàng
      </h1>
      <Suspense fallback={<OrderSkeleton />}>
        <Payment />
      </Suspense>
    </div>
  );
}
