"use client";
import { ShoppingBag } from "lucide-react";
import { useBasket } from "@/components/providers/BasketProvider";
export function CartNotice() {
  const { cart } = useBasket();
  const count = cart?.items.reduce((n, row) => n + row.quantity, 0);
  return (
    <div className="mb-6 flex gap-3 rounded-lg bg-primary-soft p-4 text-sm text-primary">
      <ShoppingBag className="size-5 shrink-0" />
      <span>
        Vui lòng đăng nhập để tiếp tục đặt hàng.{" "}
        {count ? count + " sản phẩm trong giỏ hàng" : "Giỏ hàng của bạn"} sẽ
        được giữ lại sau khi đăng nhập.
      </span>
    </div>
  );
}
