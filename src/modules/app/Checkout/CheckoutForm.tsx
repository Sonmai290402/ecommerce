"use client";
import { useRef, useState, type FormEvent } from "react";
import { Banknote, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { Field } from "@/components/forms/Fields";
import { fieldLabel, fieldControl } from "@/components/forms/styles";
import { showInvalidField } from "@/components/notifications";
import { sessionChange } from "@/components/providers/BasketProvider";
import { Button } from "@/components/ui/button";
import type { Quote } from "@/server/orders";
import { price } from "@/lib/format";
import { Products, panel, title } from "../Orders/Shared";
import { warning } from "../storefront";

export function CheckoutForm({
  quote,
  fullName,
  phone,
}: {
  quote: Quote;
  fullName: string;
  phone: string;
}) {
  const [busy, setBusy] = useState(false);
  const [conflict, setConflict] = useState("");
  const [uncertain, setUncertain] = useState(false);
  const key = useRef("");
  const pendingBody = useRef("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || conflict) return;
    const form = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    try {
      key.current ||= crypto.randomUUID();
      pendingBody.current ||= JSON.stringify({
        ...form,
        quoteId: quote.quoteId,
        paymentMethod: "COD",
      });
      const response = await fetch("/api/v1/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-YOLO-Request": "1",
          "Idempotency-Key": key.current,
        },
        body: pendingBody.current,
      });
      if (response.status === 401) {
        location.replace("/login?next=cart");
        return;
      }
      const result = await response.json();
      if (response.status === 409) {
        setConflict(result.message);
        toast.error(result.message);
        setBusy(false);
        return;
      }
      if (response.status >= 500) throw Error();
      if (!response.ok) {
        pendingBody.current = "";
        setUncertain(false);
        toast.error(result.message);
        setBusy(false);
        return;
      }
      sessionChange();
      location.replace(
        "/account/orders/" + encodeURIComponent(result.code) + "?success=1",
      );
    } catch {
      setBusy(false);
      setUncertain(true);
      toast.error(
        "Chưa nhận được xác nhận. Hãy thử lại hoặc kiểm tra đơn hàng của tôi.",
      );
    }
  }
  return (
    <form
      onSubmit={submit}
      onInvalid={showInvalidField}
      className="grid min-w-0 items-start gap-6 max-tablet:pb-20 laptop:grid-cols-[minmax(0,1.42fr)_minmax(380px,1fr)] laptop:gap-8"
    >
      <div className="min-w-0">
        <fieldset disabled={busy || uncertain} className="min-w-0">
          <legend className={title + " w-full"}>Thông tin người nhận</legend>
          <div className="mb-4 grid gap-4 tablet:grid-cols-2">
            <Field
              title="Họ và tên người nhận"
              autoComplete="name"
              name="recipientName"
              defaultValue={fullName}
              required
              maxLength={100}
            />
            <Field
              title="Số điện thoại"
              type="tel"
              autoComplete="tel"
              name="phone"
              defaultValue={phone}
              required
              maxLength={30}
            />
          </div>
          <Field
            title="Địa chỉ nhận hàng"
            name="shippingAddress"
            autoComplete="street-address"
            placeholder="Số nhà, tên đường, phường/xã, tỉnh/thành phố"
            required
            maxLength={500}
          />
          <label className={fieldLabel + " mt-4"}>
            Ghi chú đơn hàng (không bắt buộc)
            <textarea
              name="note"
              maxLength={500}
              rows={3}
              className={fieldControl}
              placeholder="Ví dụ: Gọi trước khi giao hàng…"
            />
          </label>
        </fieldset>
        <h2 className={title + " mt-8"}>Phương thức thanh toán</h2>
        <div className="flex items-start gap-3 rounded-lg border-2 border-primary bg-primary-soft/30 p-4">
          <Banknote className="mt-0.5 size-5 text-primary" />
          <div>
            <p className="font-semibold">
              Thanh toán khi nhận hàng (COD){" "}
              <span className="ml-1 hidden rounded bg-primary px-2 py-1 text-xs text-primary-foreground tablet:inline">
                Mặc định
              </span>
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Bạn sẽ thanh toán bằng tiền mặt cho nhân viên giao hàng khi nhận
              được sản phẩm.
            </p>
          </div>
        </div>
      </div>
      <aside className={panel + " bg-muted laptop:sticky laptop:top-5"}>
        <h2 className={title}>
          Sản phẩm trong đơn ({quote.items.reduce((n, i) => n + i.quantity, 0)})
        </h2>
        <Products order={quote} />
        {(conflict || uncertain) && (
          <div role="alert" className={warning}>
            {conflict ||
              "Chưa rõ đơn đã được tạo hay chưa. Bạn có thể gửi lại cùng yêu cầu."}{" "}
            <Link className="font-semibold underline" href="/account/orders">
              Xem đơn hàng của tôi
            </Link>
          </div>
        )}
        <div className="mt-5 flex items-center gap-4 max-tablet:fixed max-tablet:inset-x-0 max-tablet:bottom-0 max-tablet:z-30 max-tablet:border-t max-tablet:border-border max-tablet:bg-background max-tablet:p-4 max-tablet:pb-[max(1rem,env(safe-area-inset-bottom))]">
          <p className="shrink-0 text-xs text-muted-foreground tablet:hidden">
            Tổng cộng
            <b className="block text-base text-primary">
              {price(quote.totalVnd)}
            </b>
          </p>
          {conflict ? (
            <Button asChild size="shop" className="flex-1">
              <Link href="/cart">Kiểm tra giỏ hàng</Link>
            </Button>
          ) : (
            <Button
              size="shop"
              type="submit"
              disabled={busy}
              className="flex-1"
            >
              {busy && <LoaderCircle className="animate-spin" />}
              {uncertain ? "Thử lại" : "Đặt hàng COD"}
            </Button>
          )}
        </div>
      </aside>
    </form>
  );
}
