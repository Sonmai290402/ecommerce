"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useConfirmAction } from "@/components/notifications";
export function Cancel({ code }: { code: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [pending, start] = useTransition();
  const { confirmDialog, confirmAction } = useConfirmAction("Giữ đơn hàng");
  async function cancel() {
    if (
      busy ||
      pending ||
      !(await confirmAction(
        "Bạn muốn hủy đơn hàng " +
          code +
          "? Sau khi hủy, bạn sẽ cần đặt lại nếu muốn mua các sản phẩm này.",
        "Hủy đơn hàng",
      ))
    )
      return;
    setBusy(true);
    try {
      const response = await fetch(
        "/api/v1/orders/" + encodeURIComponent(code) + "/cancel",
        { method: "POST", headers: { "X-YOLO-Request": "1" } },
      );
      if (response.ok) toast.success("Đã hủy đơn hàng " + code + ".");
      else toast.error((await response.json()).message);
    } catch {
      toast.error(
        "Chưa nhận được phản hồi. Hãy kiểm tra lại trạng thái đơn hàng.",
      );
    } finally {
      start(() => router.refresh());
      setBusy(false);
    }
  }
  return (
    <>
      {confirmDialog}
      <Button
        variant="outline"
        size="form"
        disabled={busy || pending}
        className="border-primary text-primary hover:bg-primary-soft max-tablet:w-full"
        onClick={cancel}
      >
        Hủy đơn hàng
      </Button>
    </>
  );
}
