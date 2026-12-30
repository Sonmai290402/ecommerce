import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { href, updated } from "./catalogQuery";

export function ListingPagination({
  query,
  page,
  pages,
}: {
  query: URLSearchParams;
  page: number;
  pages: number;
}) {
  if (pages <= 1) return null;
  const start = Math.max(1, Math.min(page - 1, pages - 2));
  const numbers = [...new Set([1, start, start + 1, start + 2, pages])].filter(
    (n) => n <= pages,
  );
  function link(n: number) {
    return href(updated(query, { page: n === 1 ? "" : String(n) }));
  }
  const base = "size-9 border-border max-[360px]:size-7 laptop:size-11";
  return (
    <nav
      className="mt-8 flex items-center justify-center gap-1 laptop:mt-12 laptop:gap-2"
      aria-label="Phân trang"
    >
      {page > 1 ? (
        <Button asChild variant="outline" size="icon" className={base}>
          <Link aria-label="Trang trước" href={link(page - 1)}>
            <ChevronLeft />
          </Link>
        </Button>
      ) : (
        <Button
          variant="outline"
          size="icon"
          className={base}
          aria-label="Trang trước"
          disabled
        >
          <ChevronLeft />
        </Button>
      )}
      {numbers.map((n, i) => (
        <span className="contents" key={n}>
          {n > numbers[i - 1] + 1 && (
            <span aria-hidden="true" className="text-muted-foreground">
              …
            </span>
          )}
          <Button
            asChild
            variant={page === n ? "default" : "outline"}
            size="icon"
            className={base}
          >
            <Link
              href={link(n)}
              aria-current={page === n ? "page" : undefined}
              aria-label={"Trang " + n}
            >
              {n}
            </Link>
          </Button>
        </span>
      ))}
      {page < pages ? (
        <Button asChild variant="outline" size="icon" className={base}>
          <Link aria-label="Trang sau" href={link(page + 1)}>
            <ChevronRight />
          </Link>
        </Button>
      ) : (
        <Button
          variant="outline"
          size="icon"
          className={base}
          aria-label="Trang sau"
          disabled
        >
          <ChevronRight />
        </Button>
      )}
    </nav>
  );
}
