"use client";
import { toast } from "sonner";
import { useConfirmAction } from "@/components/notifications";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useAdminRequest, message } from "../request";
export default function Visibility({
  id,
  active,
  name,
}: {
  id: string;
  active: boolean;
  name: string;
}) {
  const [busy, setBusy] = useState(false);
  const { confirmAction, confirmDialog } = useConfirmAction();
  const router = useRouter();
  const request = useAdminRequest();
  const label = active ? "Tạm ngừng bán" : "Mở bán";
  return (
    <>
      {confirmDialog}
      <Button
        size="sm"
        variant="outline"
        disabled={busy}
        className={active ? "text-primary" : ""}
        onClick={async () => {
          if (
            !(await confirmAction(
              label + " sản phẩm “" + name + "” trên cửa hàng?",
              label + " sản phẩm",
            ))
          )
            return;
          setBusy(true);
          try {
            await request(
              "products/" + id,
              { status: active ? "HIDDEN" : "ACTIVE" },
              "PATCH",
            );
            toast.success(
              active ? "Đã tạm ngừng bán sản phẩm." : "Đã mở bán sản phẩm.",
            );
            router.refresh();
          } catch (e) {
            toast.error(message(e));
          } finally {
            setBusy(false);
          }
        }}
      >
        {label}
      </Button>
    </>
  );
}
