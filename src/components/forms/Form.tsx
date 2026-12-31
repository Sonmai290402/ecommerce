"use client";
import { toast } from "sonner";
import { useConfirmAction } from "@/components/notifications";
import { Button } from "@/components/ui/button";
import { useState, useTransition, type ReactNode, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { sessionChange } from "@/components/providers/BasketProvider";
import { fieldControl, fieldLabel } from "./styles";

function fields(form: FormData) {
  const data: Record<string, unknown> = {};
  for (const [key, val] of form) {
    const value = String(val);
    if (["sortOrder", "delta"].includes(key)) data[key] = Number(value);
    else if (key === "isActive") data[key] = value === "true";
    else data[key] = value || null;
  }
  return data;
}
type Props = {
  path: string;
  children?: ReactNode;
  label: string;
  patch?: boolean;
  upload?: boolean;
  clear?: boolean;
  quiet?: boolean;
  className?: string;
  stock?: string;
};
export function Form({
  path,
  label,
  children,
  patch,
  upload,
  clear,
  quiet,
  className = "grid",
  stock,
}: Props) {
  const { confirmAction, confirmDialog } = useConfirmAction();
  const [busy, setBusy] = useState(false);
  const [updating, start] = useTransition();
  const router = useRouter();
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || updating) return;
    const el = e.currentTarget;
    const form = new FormData(el);
    if (path === "auth/reset-password")
      form.set(
        "token",
        new URLSearchParams(location.hash.slice(1)).get("token") || "",
      );
    if (stock) {
      const delta = Number(form.get("delta"));
      if (
        !Number.isInteger(delta) ||
        delta === 0 ||
        (form.get("kind") === "RECEIPT" && delta < 0) ||
        !String(form.get("reason") ?? "").trim()
      ) {
        toast.error(
          "Cần lý do và số nguyên khác 0. Khi nhập hàng, số lượng phải dương.",
        );
        return;
      }
      if (
        !(await confirmAction(
          "Xác nhận " +
            (delta > 0 ? "tăng " : "giảm ") +
            Math.abs(delta) +
            " chiếc cho mã " +
            stock +
            "?",
        ))
      )
        return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/v1/" + path, {
        method: patch ? "PATCH" : "POST",
        headers: {
          "X-YOLO-Request": "1",
          ...(!upload ? { "Content-Type": "application/json" } : {}),
        },
        body: upload ? form : JSON.stringify(fields(form)),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401 && path !== "auth/login") {
          location.replace("/login");
          return;
        }
        toast.error(data.message || "Không thể lưu dữ liệu.");
        return;
      }
      if (path === "auth/login") {
        const hasGuest = sessionChange();
        const next = new URLSearchParams(location.search).get("next");
        location.replace(
          data.role === "CUSTOMER"
            ? next === "orders"
              ? "/account/orders"
              : hasGuest || next === "cart"
                ? "/cart"
                : "/account"
            : "/admin",
        );
        return;
      }
      if (path === "auth/logout") {
        sessionChange();
        location.replace("/login");
        return;
      }
      if (path === "auth/register" || path === "auth/reset-password") {
        location.replace(
          "/login?done=" + (path === "auth/register" ? "register" : "reset"),
        );
        return;
      }
      if (path === "admin/products" && !patch) {
        router.push("/admin/products/" + data.id);
        return;
      }
      if (clear) el.reset();
      toast.success(
        data.message ??
          (stock
            ? "Đã ghi sổ. Tồn mới " + data.availableQty + " chiếc."
            : "Đã lưu."),
      );
      if (path !== "auth/forgot-password") start(() => router.refresh());
    } catch {
      toast.error(
        "Không nhận được phản hồi. Kiểm tra lại dữ liệu trước khi thử lại.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      onSubmit={submit}
      className={`min-w-0 gap-3.5 ${className}`}
      noValidate
      method="post"
    >
      {confirmDialog}
      {children}
      <Button
        variant={quiet ? "outline" : "default"}
        size="form"
        type="submit"
        disabled={busy || updating}
      >
        {busy || updating ? "Đang xử lý…" : label}
      </Button>
    </form>
  );
}
export function FilePicker() {
  const [name, setName] = useState("");
  return (
    <label
      className={`${fieldLabel} relative cursor-pointer focus-within:outline-2 focus-within:outline-offset-3 focus-within:outline-primary`}
    >
      Ảnh JPEG, PNG hoặc WebP, tối đa 5 MB
      <span className={`${fieldControl} border-dashed text-accent!`}>
        {name || "Chọn ảnh trên thiết bị"}
      </span>
      <input
        className="absolute inset-0 min-h-11 w-full cursor-pointer text-[16px] leading-[1.4] font-normal opacity-0"
        type="file"
        name="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={(e) => setName(e.target.files?.[0]?.name ?? "")}
      />
    </label>
  );
}
