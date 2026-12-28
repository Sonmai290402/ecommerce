"use client";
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
  const router = useRouter();
  const request = useAdminRequest();
  const label = active ? "Ẩn" : "Hiện";
  return (
    <Button
      size="sm"
      variant="outline"
      disabled={busy}
      className={active ? "text-primary" : ""}
      onClick={async () => {
        if (!window.confirm(label + " sản phẩm “" + name + "” trên cửa hàng?"))
          return;
        setBusy(true);
        try {
          await request(
            "products/" + id,
            { status: active ? "HIDDEN" : "ACTIVE" },
            "PATCH",
          );
          router.refresh();
        } catch (e) {
          window.alert(message(e));
        } finally {
          setBusy(false);
        }
      }}
    >
      {label}
    </Button>
  );
}
