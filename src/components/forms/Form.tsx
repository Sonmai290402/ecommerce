"use client";
import { Button } from "@/components/ui/button";
import { useState, useTransition, type ReactNode, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { sessionChange } from "@/components/providers/BasketProvider";
import { fieldControl, fieldLabel } from "./styles";

function fields(form: FormData) {
  const data: Record<string, unknown> = {};
  const sizes = new Map<string, Record<string, string | number>>();
  for (const [key, val] of form) {
    const value = String(val);
    if (key.startsWith("measure/")) {
      if (!value) continue;
      const [, size, field] = key.split("/");
      const row = sizes.get(size) ?? { size };
      row[field] = Number(value);
      sizes.set(size, row);
    } else if (["sortOrder", "delta"].includes(key)) data[key] = Number(value);
    else if (key === "isActive") data[key] = value === "true";
    else data[key] = value || null;
  }
  if (
    sizes.size ||
    Array.from(form.keys()).some((key) => key.startsWith("measure/"))
  )
    data.sizeGuide = {
      unit: "cm",
      basis: "garment",
      rows: Array.from(sizes.values()),
    };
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
  const [busy, setBusy] = useState(false);
  const [updating, start] = useTransition();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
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
        setNotice("");
        setError(
          "Cần lý do và số nguyên khác 0. Khi nhập hàng, số lượng phải dương.",
        );
        return;
      }
      if (
        !window.confirm(
          "Xác nhận " +
            (delta > 0 ? "tăng " : "giảm ") +
            Math.abs(delta) +
            " chiếc cho mã " +
            stock +
            "?",
        )
      )
        return;
    }
    setBusy(true);
    setError("");
    setNotice("");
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
        setError(data.message || "Không thể lưu dữ liệu.");
        return;
      }
      if (path === "auth/login") {
        const hasGuest = sessionChange();
        const fromCart =
          new URLSearchParams(location.search).get("next") === "cart";
        location.replace(
          data.role === "CUSTOMER"
            ? hasGuest || fromCart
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
      setNotice(
        data.message ??
          (stock
            ? "Đã ghi sổ. Tồn mới " + data.availableQty + " chiếc."
            : "Đã lưu."),
      );
      if (path !== "auth/forgot-password") start(() => router.refresh());
    } catch {
      setError(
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
      onChange={() => {
        setError("");
        setNotice("");
      }}
    >
      {children}
      <Button
        variant={quiet ? "outline" : "default"}
        size="form"
        type="submit"
        disabled={busy || updating}
      >
        {busy || updating ? "Đang xử lý…" : label}
      </Button>
      {error && (
        <p className="basis-full text-[14px] text-primary" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="basis-full text-[14px] text-[#14543a]" role="status">
          {notice}
        </p>
      )}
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
