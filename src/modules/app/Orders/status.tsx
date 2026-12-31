import type { OrderStatus } from "@/generated/prisma/client";
export const labels = {
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  SHIPPING: "Đang giao",
  DELIVERED: "Đã giao",
  CANCELLED: "Đã hủy",
  RETURNING: "Đang hoàn",
  RETURNED: "Đã nhận lại",
} satisfies Record<OrderStatus, string>;
export function Badge({ status }: { status: OrderStatus }) {
  const style =
    status === "PENDING"
      ? "bg-primary-soft text-primary"
      : status === "SHIPPING" || status === "CONFIRMED"
        ? "border border-primary/30 bg-subtle text-primary"
        : "bg-muted";
  return (
    <span
      className={
        "inline-flex shrink-0 rounded-full px-3 py-1 text-xs font-medium " +
        style
      }
    >
      {labels[status]}
    </span>
  );
}
export const date = (d: Date) =>
  d.toLocaleDateString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
export const time = (d: Date) =>
  d.toLocaleTimeString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
  });
