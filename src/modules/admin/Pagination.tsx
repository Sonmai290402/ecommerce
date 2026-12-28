import Link from "next/link";
import { adminLink, toolbar } from "./styles";

export default function Pagination({
  data,
  sku = "",
  history = false,
}: {
  data: { page: number; pageSize: number; total: number };
  sku?: string;
  history?: boolean;
}) {
  const { page, pageSize, total } = data;
  const url = (n: number) =>
    "?" +
    new URLSearchParams({ sku, [history ? "history" : "page"]: String(n) }) +
    (history ? "#history" : "");
  return total > pageSize || page > 1 ? (
    <div className={toolbar}>
      {page > 1 && (
        <Link className={adminLink} href={url(page - 1)}>
          ← Trang trước
        </Link>
      )}
      <small className="text-[14px] text-[#666]">
        Trang {page} · {total} kết quả
      </small>
      {page * pageSize < total && (
        <Link className={adminLink} href={url(page + 1)}>
          Trang sau →
        </Link>
      )}
    </div>
  ) : null;
}
