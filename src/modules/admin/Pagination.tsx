import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
export default function Pagination({
  data,
  filters,
}: {
  data: { page: number; pageSize: number; total: number };
  filters: Record<string, string>;
}) {
  const { page, pageSize, total } = data;
  const last = Math.max(1, Math.ceil(total / pageSize));
  const start = Math.max(1, Math.min(last - 4, page - 2));
  const url = (n: number) =>
    "?" + new URLSearchParams({ ...filters, page: String(n) });
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 p-4 text-muted-foreground">
      <span>
        Hiển thị {total ? (page - 1) * pageSize + 1 : 0}–
        {Math.min(page * pageSize, total)} trên tổng {total} sản phẩm
      </span>
      <nav aria-label="Phân trang" className="flex gap-1">
        {[
          page - 1,
          ...Array.from({ length: Math.min(5, last) }, (_, i) => start + i),
          page + 1,
        ].map((n, i, arr) => {
          const prev = i === 0,
            next = i === arr.length - 1;
          const title = prev
            ? "Trang trước"
            : next
              ? "Trang sau"
              : "Trang " + n;
          const content = prev ? <ChevronLeft /> : next ? <ChevronRight /> : n;
          return n < 1 || n > last ? (
            <Button
              key={title}
              disabled
              size="icon-sm"
              variant="outline"
              aria-label={title}
            >
              {content}
            </Button>
          ) : (
            <Button
              key={title}
              asChild
              size="icon-sm"
              variant={!prev && !next && n === page ? "default" : "outline"}
            >
              <Link
                aria-label={title}
                aria-current={n === page ? "page" : undefined}
                href={url(n)}
              >
                {content}
              </Link>
            </Button>
          );
        })}
      </nav>
    </div>
  );
}
